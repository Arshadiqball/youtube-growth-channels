// API Base URL
const API_BASE = '/api/v1';

// State management
let currentJobId = null;
let pollInterval = null;
let currentTab = 'general';
let currentAnalysisResults = null; // Store analysis results for insights tab

// Chart instances storage
let topicChartInstance = null;
let engagementChartInstance = null;
let shortsLongChartInstance = null;
let postingFrequencyChartInstance = null;
let weeklyPatternChartInstance = null;

// Check if Chart.js is available
function ensureChartLoaded() {
    if (typeof Chart === 'undefined') {
        console.error('Chart.js is not loaded. Please ensure Chart.js is included before app.js');
        console.error('Trying to load Chart.js from CDN...');
        
        // Try to load Chart.js dynamically
        const script = document.createElement('script');
        script.src = 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.umd.min.js';
        script.onload = function() {
            console.log('Chart.js loaded successfully');
        };
        script.onerror = function() {
            console.error('Failed to load Chart.js from CDN');
        };
        document.head.appendChild(script);
        
        return false;
    }
    return true;
}

// Initialize function
function initializeApp() {
    // Check if we have a job ID in URL
    const urlParams = new URLSearchParams(window.location.search);
    const jobId = urlParams.get('job');
    if (jobId) {
        currentJobId = jobId; // Set currentJobId from URL
        checkJobStatus(jobId);
    }

    // Form submission
    const analyzeForm = document.getElementById('analyzeForm');
    if (analyzeForm) {
        analyzeForm.addEventListener('submit', handleFormSubmit);
    } else {
        console.error('analyzeForm element not found');
    }
}

// Initialize when DOM is ready or immediately if already loaded
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeApp);
} else {
    // DOM is already loaded, initialize immediately
    initializeApp();
}

// Handle form submission
async function handleFormSubmit(e) {
    e.preventDefault();
    
    const channelUrl = document.getElementById('channelUrl').value.trim();
    if (!channelUrl) return;

    // Show loading state
    showLoading();
    hideError();
    hideResults();
    // Clean up any existing charts
    destroyAllCharts();

    try {
        const response = await fetch(`${API_BASE}/analyze-channel`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({ channel_url: channelUrl }),
        });

        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'Failed to start analysis');
        }

        const data = await response.json();
        currentJobId = data.job_id;
        
        // Update URL with job ID
        window.history.pushState({}, '', `?job=${currentJobId}`);
        
        // Start polling for status
        startPolling(currentJobId);
        
    } catch (error) {
        showError(error.message);
        hideLoading();
    }
}

// Start polling for job status
function startPolling(jobId) {
    // Clear any existing interval
    if (pollInterval) {
        clearInterval(pollInterval);
    }

    // Poll immediately
    checkJobStatus(jobId);

    // Then poll every 3 seconds
    pollInterval = setInterval(() => {
        checkJobStatus(jobId);
    }, 3000);
}

// Check job status
async function checkJobStatus(jobId) {
    try {
        const response = await fetch(`${API_BASE}/analysis/${jobId}`);
        if (!response.ok) throw new Error('Failed to check status');

        const job = await response.json();
        
        updateLoadingStatus(job.status);

        if (job.status === 'completed') {
            clearInterval(pollInterval);
            hideLoading();
            await loadResults(jobId);
        } else if (job.status === 'failed') {
            clearInterval(pollInterval);
            hideLoading();
            showError('Analysis failed. Please try again.');
        }
        // If pending or processing, continue polling
        
    } catch (error) {
        console.error('Error checking status:', error);
    }
}

// Load analysis results
async function loadResults(jobId) {
    try {
        // Ensure currentJobId is set
        if (!currentJobId) {
            currentJobId = jobId;
        }
        
        const response = await fetch(`${API_BASE}/analysis/${jobId}/result`);
        if (!response.ok) throw new Error('Failed to load results');

        const results = await response.json();
        currentAnalysisResults = results; // Store for other tabs
        displayResults(results);
        
    } catch (error) {
        showError('Failed to load analysis results: ' + error.message);
    }
}

// Display results
function displayResults(results) {
    if (!results) {
        showError('No analysis results available');
        return;
    }
    
    // Store results for insights tab
    currentAnalysisResults = results;
    
    showResults();
    
    try {
        // Channel Info
        if (results.channel_title) {
            displayChannelInfo(results);
        }
        
        // Strategy Blueprint
        if (results.strategy_blueprint) {
            displayStrategyBlueprint(results.strategy_blueprint);
        }
        
        // Timing Analysis
        if (results.upload_timing) {
            displayTimingAnalysis(results.upload_timing);
        }
        
        // Frequency Analysis
        if (results.publishing_frequency) {
            displayFrequencyAnalysis(results.publishing_frequency);
        }
        
        // Topic Clusters
        if (results.topic_clusters && Array.isArray(results.topic_clusters)) {
            displayTopicClusters(results.topic_clusters);
        }
        
        // Engagement Analysis
        if (results.engagement) {
            displayEngagementAnalysis(results.engagement);
        }
        
        // Shorts vs Long
        if (results.shorts_vs_long) {
            displayShortsLongComparison(results.shorts_vs_long);
        }
        
        // Metadata Analysis
        if (results.metadata) {
            displayMetadataAnalysis(results.metadata);
        }
        
        // Thumbnail Analysis
        if (results.thumbnails) {
            displayThumbnailAnalysis(results.thumbnails);
        }
        
        // Ranking Signals
        if (results.ranking_signals) {
            displayRankingSignals(results.ranking_signals);
        }
        
        // Load insights if on insights tab
        if (currentTab === 'insights') {
            loadChannelInsights();
        } else if (currentTab === 'keywords') {
            loadKeywordExplorer();
        }
    } catch (error) {
        console.error('Error displaying results:', error);
        showError('Error displaying analysis results: ' + error.message);
    }
}

// Display Channel Info
function displayChannelInfo(results) {
    const container = document.getElementById('channelInfo');
    if (!container) return;
    
    const channelTitle = results.channel_title || 'Unknown Channel';
    const videosAnalyzed = results.videos_analyzed || 0;
    const analysisDate = results.analysis_date 
        ? new Date(results.analysis_date).toLocaleDateString() 
        : new Date().toLocaleDateString();
    
    container.innerHTML = `
        <div class="stat-card p-4 rounded-lg">
            <p class="metric-label">Channel Name</p>
            <p class="metric-value text-2xl">${escapeHtml(channelTitle)}</p>
        </div>
        <div class="stat-card p-4 rounded-lg">
            <p class="metric-label">Videos Analyzed</p>
            <p class="metric-value text-2xl">${videosAnalyzed}</p>
        </div>
        <div class="stat-card p-4 rounded-lg">
            <p class="metric-label">Analysis Date</p>
            <p class="metric-value text-2xl">${analysisDate}</p>
        </div>
    `;
}

// Display Strategy Blueprint
function displayStrategyBlueprint(blueprint) {
    const container = document.getElementById('strategyBlueprint');
    if (!container || !blueprint) return;
    
    const playbook = blueprint.step_by_step_playbook || [];
    const uploadSchedule = blueprint.upload_schedule || {};
    const titleFormula = blueprint.title_formula || 'No formula available';
    const thumbnailGuidelines = blueprint.thumbnail_guidelines || 'No guidelines available';
    const engagementTactics = blueprint.engagement_tactics || [];
    
    container.innerHTML = `
        <div class="mb-6">
            <div class="flex items-center mb-6">
                <div class="flex items-center justify-center w-12 h-12 rounded-full mr-4" style="background: linear-gradient(135deg, rgba(255, 0, 0, 0.2) 0%, rgba(255, 0, 0, 0.1) 100%);">
                    <i class="fas fa-list-check text-xl" style="color: var(--youtube-red);"></i>
                </div>
                <div>
                    <h4 class="text-2xl font-bold mb-1" style="color: var(--text-primary);">
                        Step-by-Step Playbook
                    </h4>
                    <p class="text-sm" style="color: var(--text-secondary);">Follow these steps to optimize your channel strategy</p>
                </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                ${playbook.length > 0 
                    ? (() => {
                        // Group steps: collect main steps with their sub-steps
                        const steps = [];
                        let currentStep = null;
                        
                        playbook.forEach((step) => {
                            if (!step || step.trim() === '') return;
                            
                            const trimmedStep = step.trim();
                            const mainStepMatch = trimmedStep.match(/^(\d+)\.\s*(.+)/);
                            const isSubStep = step.startsWith('   -') || step.startsWith('  -') || step.startsWith('-');
                            
                            if (mainStepMatch) {
                                // Save previous step if exists
                                if (currentStep) {
                                    steps.push(currentStep);
                                }
                                
                                // Start new step
                                const stepNumber = parseInt(mainStepMatch[1]);
                                const stepTitle = mainStepMatch[2];
                                
                                // Detect step type for icon
                                const stepText = stepTitle.toLowerCase();
                                let icon = 'fa-circle-check';
                                let iconColor = 'var(--youtube-red)';
                                let bgGradient = 'linear-gradient(135deg, rgba(255, 0, 0, 0.1) 0%, rgba(255, 0, 0, 0.05) 100%)';
                                let borderColor = 'rgba(255, 0, 0, 0.2)';
                                
                                if (stepText.includes('content') || stepText.includes('video')) {
                                    icon = 'fa-video';
                                    iconColor = 'var(--accent-blue)';
                                    bgGradient = 'linear-gradient(135deg, rgba(62, 166, 255, 0.1) 0%, rgba(62, 166, 255, 0.05) 100%)';
                                    borderColor = 'rgba(62, 166, 255, 0.2)';
                                } else if (stepText.includes('title') || stepText.includes('seo')) {
                                    icon = 'fa-heading';
                                    iconColor = 'var(--success-green)';
                                    bgGradient = 'linear-gradient(135deg, rgba(0, 212, 170, 0.1) 0%, rgba(0, 212, 170, 0.05) 100%)';
                                    borderColor = 'rgba(0, 212, 170, 0.2)';
                                } else if (stepText.includes('thumbnail') || stepText.includes('image')) {
                                    icon = 'fa-image';
                                    iconColor = 'var(--warning-yellow)';
                                    bgGradient = 'linear-gradient(135deg, rgba(255, 165, 0, 0.1) 0%, rgba(255, 165, 0, 0.05) 100%)';
                                    borderColor = 'rgba(255, 165, 0, 0.2)';
                                } else if (stepText.includes('schedule') || stepText.includes('time') || stepText.includes('upload')) {
                                    icon = 'fa-calendar-alt';
                                    iconColor = 'var(--youtube-red)';
                                    bgGradient = 'linear-gradient(135deg, rgba(255, 0, 0, 0.1) 0%, rgba(255, 0, 0, 0.05) 100%)';
                                    borderColor = 'rgba(255, 0, 0, 0.2)';
                                } else if (stepText.includes('engage') || stepText.includes('comment') || stepText.includes('like')) {
                                    icon = 'fa-heart';
                                    iconColor = '#f85149';
                                    bgGradient = 'linear-gradient(135deg, rgba(248, 81, 73, 0.1) 0%, rgba(248, 81, 73, 0.05) 100%)';
                                    borderColor = 'rgba(248, 81, 73, 0.2)';
                                } else if (stepText.includes('analyze') || stepText.includes('track') || stepText.includes('monitor')) {
                                    icon = 'fa-chart-line';
                                    iconColor = 'var(--success-green)';
                                    bgGradient = 'linear-gradient(135deg, rgba(0, 212, 170, 0.1) 0%, rgba(0, 212, 170, 0.05) 100%)';
                                    borderColor = 'rgba(0, 212, 170, 0.2)';
                                } else if (stepText.includes('focus') || stepText.includes('cluster') || stepText.includes('topic')) {
                                    icon = 'fa-tags';
                                    iconColor = 'var(--accent-blue)';
                                    bgGradient = 'linear-gradient(135deg, rgba(62, 166, 255, 0.1) 0%, rgba(62, 166, 255, 0.05) 100%)';
                                    borderColor = 'rgba(62, 166, 255, 0.2)';
                                }
                                
                                currentStep = {
                                    number: stepNumber,
                                    title: stepTitle,
                                    icon: icon,
                                    iconColor: iconColor,
                                    bgGradient: bgGradient,
                                    borderColor: borderColor,
                                    subSteps: []
                                };
                            } else if (isSubStep && currentStep) {
                                const subStepText = trimmedStep.replace(/^[-•]\s*/, '').trim();
                                if (subStepText) {
                                    currentStep.subSteps.push(subStepText);
                                }
                            } else if (currentStep && !isSubStep) {
                                // Regular text line - add as sub-step
                                currentStep.subSteps.push(trimmedStep);
                            }
                        });
                        
                        // Don't forget the last step
                        if (currentStep) {
                            steps.push(currentStep);
                        }
                        
                        // Render steps as cards
                        return steps.map(step => {
                            const subStepsHtml = step.subSteps.length > 0 
                                ? `<div class="mt-4 space-y-2">
                                    ${step.subSteps.map(subStep => `
                                        <div class="flex items-start">
                                            <div class="flex items-center justify-center w-5 h-5 rounded-full mr-3 mt-0.5 flex-shrink-0" style="background: ${step.iconColor}20; border: 1px solid ${step.iconColor}40;">
                                                <i class="fas fa-check text-xs" style="color: ${step.iconColor};"></i>
                                            </div>
                                            <p class="flex-1 leading-relaxed text-sm" style="color: var(--text-secondary);">${escapeHtml(subStep)}</p>
                                        </div>
                                    `).join('')}
                                </div>`
                                : '';
                            
                            return `
                                <div class="linkedin-card p-6 fade-in" style="background: ${step.bgGradient}; border: 1px solid ${step.borderColor}; transition: all 0.3s ease;">
                                    <div class="flex items-start mb-3">
                                        <div class="flex items-center justify-center w-12 h-12 rounded-lg mr-4 flex-shrink-0" style="background: ${step.iconColor}20; border: 2px solid ${step.borderColor};">
                                            <i class="fas ${step.icon} text-xl" style="color: ${step.iconColor};"></i>
                                        </div>
                                        <div class="flex-1">
                                            <div class="flex items-center mb-2">
                                                <span class="flex items-center justify-center w-8 h-8 rounded-full font-bold text-sm mr-3" style="background: ${step.iconColor}; color: white;">
                                                    ${step.number}
                                                </span>
                                                <h5 class="font-bold text-lg leading-tight" style="color: var(--text-primary);">${escapeHtml(step.title)}</h5>
                                            </div>
                                        </div>
                                    </div>
                                    ${subStepsHtml}
                                </div>
                            `;
                        }).join('');
                    })()
                    : '<div class="col-span-2 text-center py-8"><p style="color: var(--text-muted);"><i class="fas fa-inbox mr-2"></i>No playbook available</p></div>'
                }
            </div>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="linkedin-card p-6">
                <h4 class="font-bold mb-3" style="color: var(--text-primary);">
                    <i class="fas fa-calendar mr-2" style="color: var(--youtube-red);"></i>Upload Schedule
                </h4>
                <p class="text-sm mb-2" style="color: var(--text-secondary);">Best Days: ${(uploadSchedule.recommended_days || []).join(', ') || 'N/A'}</p>
                <p class="text-sm mb-2" style="color: var(--text-secondary);">Best Hours: ${(uploadSchedule.recommended_hours || []).join(', ') || 'N/A'}</p>
                <p class="text-sm" style="color: var(--text-secondary);">Target: ${uploadSchedule.target_uploads_per_week || 0} videos/week</p>
            </div>
            
            <div class="linkedin-card p-6">
                <h4 class="font-bold mb-3" style="color: var(--text-primary);">
                    <i class="fas fa-heading mr-2" style="color: var(--success-green);"></i>Title Formula
                </h4>
                <p style="color: var(--text-secondary);">${escapeHtml(titleFormula)}</p>
            </div>
            
            <div class="linkedin-card p-6">
                <h4 class="font-bold mb-3" style="color: var(--text-primary);">
                    <i class="fas fa-image mr-2" style="color: var(--accent-blue);"></i>Thumbnail Guidelines
                </h4>
                <p style="color: var(--text-secondary);">${escapeHtml(thumbnailGuidelines)}</p>
            </div>
            
            <div class="linkedin-card p-6">
                <h4 class="font-bold mb-3" style="color: var(--text-primary);">
                    <i class="fas fa-lightbulb mr-2" style="color: var(--warning-yellow);"></i>Engagement Tactics
                </h4>
                <ul class="list-disc list-inside space-y-1">
                    ${engagementTactics.length > 0
                        ? engagementTactics.map(tactic => 
                            `<li style="color: var(--text-secondary); font-size: 14px;">${escapeHtml(tactic)}</li>`
                        ).join('')
                        : '<li style="color: var(--text-muted); font-size: 14px;">No tactics available</li>'
                    }
                </ul>
            </div>
        </div>
    `;
}

// Display Timing Analysis
function displayTimingAnalysis(timing) {
    if (!timing) return;
    
    // Best days
    const bestDaysContainer = document.getElementById('bestDays');
    if (bestDaysContainer) {
        const bestDays = timing.best_upload_days || [];
        bestDaysContainer.innerHTML = bestDays.length > 0
            ? bestDays.map(day => 
                `<span class="badge badge-primary">${escapeHtml(day)}</span>`
            ).join('')
            : '<span class="text-sm" style="color: var(--text-muted);">No data available</span>';
    }

    // Best hours - show Pakistan time with UTC conversion
    const bestHoursContainer = document.getElementById('bestHours');
    if (bestHoursContainer) {
        const bestHours = timing.best_upload_hours || [];
        let hoursData = [];
        
        if (timing.best_upload_hours_detailed && Array.isArray(timing.best_upload_hours_detailed)) {
            hoursData = timing.best_upload_hours_detailed;
        } else if (Array.isArray(bestHours)) {
            hoursData = bestHours.map(h => {
                if (typeof h === 'string') {
                    return {pkt: h};
                }
                return {pkt: String(h)};
            });
        }
        
        bestHoursContainer.innerHTML = hoursData.length > 0
            ? hoursData.map(hourData => {
                if (typeof hourData === 'string') {
                    return `<span class="badge badge-primary" title="Pakistan Time">${escapeHtml(hourData)} PKT</span>`;
                }
                return `<span class="badge badge-primary" title="UTC: ${hourData.utc || ''}">${escapeHtml(hourData.pkt || hourData)} PKT</span>`;
            }).join('')
            : '<span class="text-sm" style="color: var(--text-muted);">No data available</span>';
    }

    // Heatmap - use Pakistan time heatmap if available
    const heatmapData = timing.day_hour_heatmap_pkt || timing.day_hour_heatmap || {};
    if (Object.keys(heatmapData).length > 0) {
        createTimingHeatmap(heatmapData, timing.timezone || 'Pakistan Time (PKT)');
    }
}

// Create timing heatmap table
function createTimingHeatmap(heatmapData, timezone = 'Pakistan Time (PKT)') {
    const container = document.getElementById('timingHeatmapTable');
    if (!container) return;

    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    const hours = Array.from({length: 24}, (_, i) => i);
    
    // Find max value for color intensity
    let maxValue = 0;
    days.forEach(day => {
        hours.forEach(hour => {
            const value = heatmapData[day]?.[String(hour)] || 0;
            if (value > maxValue) maxValue = value;
        });
    });

    // Create table HTML with dark mode styling and LinkedIn-like design
    let tableHTML = `
        <div class="mb-4">
            <p class="text-sm mb-2" style="color: var(--text-secondary);">
                <i class="fas fa-clock mr-2" style="color: var(--youtube-red);"></i>
                All times shown in <strong style="color: var(--text-primary);">${timezone}</strong>
            </p>
        </div>
        <div class="overflow-x-auto rounded-lg" style="border: 1px solid var(--dark-border);">
            <table class="w-full text-xs border-collapse" style="border-color: var(--dark-border);">
                <thead>
                    <tr style="background-color: var(--dark-surface-hover);">
                        <th class="p-3 border sticky left-0 z-10 font-semibold" style="background-color: var(--dark-surface-hover); border-color: var(--dark-border); color: var(--text-primary); min-width: 100px;">Day/Hour</th>`;
    
    hours.forEach(hour => {
        const utcHour = (hour - 5 + 24) % 24; // Convert PKT to UTC
        tableHTML += `<th class="p-2 border text-center font-semibold" style="background-color: var(--dark-surface-hover); border-color: var(--dark-border); color: var(--text-secondary);" title="UTC: ${utcHour}:00">${hour}</th>`;
    });
    
    tableHTML += `</tr></thead><tbody>`;

    days.forEach(day => {
        tableHTML += `<tr style="transition: background-color 0.2s;">
            <td class="p-3 border font-semibold sticky left-0 z-10" style="background-color: var(--dark-surface); border-color: var(--dark-border); color: var(--text-primary);">${day}</td>`;
        hours.forEach(hour => {
            const value = heatmapData[day]?.[String(hour)] || 0;
            const intensity = maxValue > 0 ? value / maxValue : 0;
            // Use LinkedIn blue gradient for dark mode
            const bgColor = intensity > 0.7 
                ? `rgba(255, 0, 0, ${0.6 + intensity * 0.4})` 
                : intensity > 0.3 
                    ? `rgba(255, 0, 0, ${0.3 + intensity * 0.3})`
                    : `rgba(255, 0, 0, ${intensity * 0.2})`;
            const textColor = intensity > 0.5 ? '#ffffff' : 'var(--text-primary)';
            const utcHour = (hour - 5 + 24) % 24;
            tableHTML += `<td class="p-2 border text-center font-semibold cursor-pointer hover:opacity-80 transition-opacity" 
                style="background-color: ${bgColor}; border-color: var(--dark-border); color: ${textColor};" 
                title="${day} ${hour}:00 PKT (${utcHour}:00 UTC) - ${value} upload${value !== 1 ? 's' : ''}">
                ${value || ''}
            </td>`;
        });
        tableHTML += '</tr>';
    });

    tableHTML += `</tbody></table></div>`;
    container.innerHTML = tableHTML;
}

// Display Frequency Analysis
function displayFrequencyAnalysis(frequency) {
    if (!frequency) return;
    
    const avgUploadsEl = document.getElementById('avgUploads');
    const consistencyScoreEl = document.getElementById('consistencyScore');
    
    if (avgUploadsEl) {
        const avgUploads = frequency.avg_uploads_per_week || 0;
        avgUploadsEl.textContent = avgUploads.toFixed(1);
    }
    
    if (consistencyScoreEl) {
        const consistency = frequency.upload_consistency_score || 0;
        consistencyScoreEl.textContent = (consistency * 100).toFixed(0) + '%';
    }
}

// Display Topic Clusters
function displayTopicClusters(clusters) {
    const container = document.getElementById('topicClusters');
    if (!container || !Array.isArray(clusters) || clusters.length === 0) {
        if (container) {
            container.innerHTML = '<p class="text-sm" style="color: var(--text-muted);">No topic clusters available</p>';
        }
        return;
    }
    
    container.innerHTML = clusters.slice(0, 5).map((cluster, idx) => {
        const clusterId = cluster.cluster_id !== undefined ? cluster.cluster_id : idx;
        const keywords = cluster.topic_keywords || [];
        const videoCount = cluster.video_count || 0;
        const avgViews = cluster.avg_views || 0;
        const engagementRate = cluster.avg_engagement_rate || 0;
        
        return `
        <div class="linkedin-card p-6">
            <div class="flex justify-between items-start mb-3">
                <h4 class="text-lg font-bold" style="color: var(--text-primary);">Cluster ${clusterId + 1}</h4>
                <span class="badge badge-primary">
                    ${videoCount} videos
                </span>
            </div>
            <p class="text-sm mb-2" style="color: var(--text-secondary);">
                <strong style="color: var(--text-primary);">Keywords:</strong> ${keywords.slice(0, 10).map(k => escapeHtml(k)).join(', ') || 'None'}
            </p>
            <div class="grid grid-cols-2 gap-4 mt-4">
                <div>
                    <p class="metric-label">Avg Views</p>
                    <p class="metric-value text-xl" style="color: var(--accent-blue);">${formatNumber(avgViews)}</p>
                </div>
                <div>
                    <p class="metric-label">Engagement Rate</p>
                    <p class="metric-value text-xl" style="color: var(--success-green);">${(engagementRate * 100).toFixed(2)}%</p>
                </div>
            </div>
        </div>
    `;
    }).join('');

    // Create chart
    createTopicChart(clusters);
}

// Create topic clusters chart
function createTopicChart(clusters) {
    if (!ensureChartLoaded()) return;
    
    const ctx = document.getElementById('topicChart');
    if (!ctx) return;

    // Destroy existing chart if it exists
    if (topicChartInstance) {
        topicChartInstance.destroy();
        topicChartInstance = null;
    }

    topicChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: clusters.map(c => `Cluster ${c.cluster_id + 1}`),
            datasets: [{
                label: 'Average Views',
                data: clusters.map(c => c.avg_views),
                backgroundColor: 'rgba(255, 0, 0, 0.6)',
                borderColor: 'rgba(255, 0, 0, 1)',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            aspectRatio: 1.5,
            plugins: {
                legend: { 
                    display: false,
                    position: 'bottom',
                    labels: { 
                        color: '#8b949e',
                        padding: 10,
                        font: { size: 12 }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(22, 27, 34, 0.95)',
                    titleColor: '#c9d1d9',
                    bodyColor: '#8b949e',
                    borderColor: '#30363d',
                    borderWidth: 1
                }
            },
            scales: {
                x: {
                    ticks: { 
                        color: '#8b949e',
                        font: { size: 11 }
                    },
                    grid: { color: '#30363d' }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        color: '#8b949e',
                        font: { size: 11 },
                        callback: function(value) {
                            return formatNumber(value);
                        }
                    },
                    grid: { color: '#30363d' }
                }
            }
        }
    });
}

// Display Engagement Analysis
function displayEngagementAnalysis(engagement) {
    const container = document.getElementById('engagementAnalysis');
    container.innerHTML = `
        <div class="stat-card p-6 rounded-lg">
            <p class="metric-label">Average Like Rate</p>
            <p class="metric-value" style="color: #f85149;">${(engagement.avg_like_rate * 100).toFixed(2)}%</p>
        </div>
        <div class="stat-card p-6 rounded-lg">
            <p class="metric-label">Average Comment Rate</p>
            <p class="metric-value" style="color: var(--youtube-red);">${(engagement.avg_comment_rate * 100).toFixed(2)}%</p>
        </div>
    `;

    // Create engagement chart
    createEngagementChart(engagement);
}

// Create engagement chart
function createEngagementChart(engagement) {
    if (!engagement) return;
    if (!ensureChartLoaded()) return;
    
    const ctx = document.getElementById('engagementChart');
    if (!ctx) return;

    // Destroy existing chart if it exists
    if (engagementChartInstance) {
        engagementChartInstance.destroy();
        engagementChartInstance = null;
    }

    engagementChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Like Rate', 'Comment Rate', 'Questions in Titles', 'CTA Usage'],
            datasets: [{
                data: [
                    engagement.avg_like_rate * 100,
                    engagement.avg_comment_rate * 100,
                    engagement.question_in_title_frequency * 100,
                    engagement.cta_phrases_frequency * 100
                ],
                backgroundColor: [
                    'rgba(248, 81, 73, 0.6)',
                    'rgba(255, 0, 0, 0.6)',
                    'rgba(210, 153, 34, 0.6)',
                    'rgba(88, 166, 255, 0.6)'
                ],
                borderColor: [
                    '#f85149',
                    '#ff0000',
                    '#d29922',
                    '#58a6ff'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            aspectRatio: 1,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { 
                        color: '#8b949e',
                        padding: 15,
                        font: {
                            size: 12
                        }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(22, 27, 34, 0.95)',
                    titleColor: '#c9d1d9',
                    bodyColor: '#8b949e',
                    borderColor: '#30363d',
                    borderWidth: 1
                }
            }
        }
    });
}

// Display Shorts vs Long Comparison
function displayShortsLongComparison(comparison) {
    if (!comparison) return;
    
    const container = document.getElementById('shortsLongComparison');
    if (!container) return;
    
    const shortsEfficiency = comparison.shorts_view_efficiency || 0;
    const longEfficiency = comparison.long_view_efficiency || 0;
    const shortsViews = comparison.shorts_avg_views || 0;
    const longViews = comparison.long_avg_views || 0;
    const shortsEngagement = (comparison.shorts_avg_engagement_rate || 0) * 100;
    const longEngagement = (comparison.long_avg_engagement_rate || 0) * 100;
    
    container.innerHTML = `
        <div class="linkedin-card p-6">
            <h4 class="font-bold mb-3" style="color: var(--text-primary);">Shorts</h4>
            <p class="text-sm mb-1" style="color: var(--text-secondary);">View Efficiency: <span style="color: var(--text-primary); font-weight: 600;">${shortsEfficiency.toFixed(0)} views/min</span></p>
            <p class="text-sm mb-1" style="color: var(--text-secondary);">Avg Views: <span style="color: var(--text-primary); font-weight: 600;">${formatNumber(shortsViews)}</span></p>
            <p class="text-sm" style="color: var(--text-secondary);">Engagement: <span style="color: var(--text-primary); font-weight: 600;">${shortsEngagement.toFixed(2)}%</span></p>
        </div>
        <div class="linkedin-card p-6">
            <h4 class="font-bold mb-3" style="color: var(--text-primary);">Long-form</h4>
            <p class="text-sm mb-1" style="color: var(--text-secondary);">View Efficiency: <span style="color: var(--text-primary); font-weight: 600;">${comparison.long_view_efficiency.toFixed(0)} views/min</span></p>
            <p class="text-sm mb-1" style="color: var(--text-secondary);">Avg Views: <span style="color: var(--text-primary); font-weight: 600;">${formatNumber(comparison.long_avg_views)}</span></p>
            <p class="text-sm" style="color: var(--text-secondary);">Engagement: <span style="color: var(--text-primary); font-weight: 600;">${(comparison.long_avg_engagement_rate * 100).toFixed(2)}%</span></p>
        </div>
    `;

    // Create comparison chart
    createShortsLongChart(comparison);
}

// Create shorts vs long chart
function createShortsLongChart(comparison) {
    if (!comparison) return;
    if (!ensureChartLoaded()) return;
    
    const ctx = document.getElementById('shortsLongChart');
    if (!ctx) return;

    // Destroy existing chart if it exists
    if (shortsLongChartInstance) {
        shortsLongChartInstance.destroy();
        shortsLongChartInstance = null;
    }

    shortsLongChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: ['Shorts', 'Long-form'],
            datasets: [
                {
                    label: 'View Efficiency (views/min)',
                    data: [comparison.shorts_view_efficiency, comparison.long_view_efficiency],
                    backgroundColor: 'rgba(210, 153, 34, 0.6)',
                    borderColor: '#d29922',
                    borderWidth: 2
                },
                {
                    label: 'Avg Views (K)',
                    data: [comparison.shorts_avg_views / 1000, comparison.long_avg_views / 1000],
                    backgroundColor: 'rgba(255, 0, 0, 0.6)',
                    borderColor: '#ff0000',
                    borderWidth: 2
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            aspectRatio: 1.5,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { 
                        color: '#8b949e',
                        padding: 15,
                        font: { size: 12 }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(22, 27, 34, 0.95)',
                    titleColor: '#c9d1d9',
                    bodyColor: '#8b949e',
                    borderColor: '#30363d',
                    borderWidth: 1
                }
            },
            scales: {
                x: {
                    ticks: { 
                        color: '#8b949e',
                        font: { size: 11 }
                    },
                    grid: { color: '#30363d' }
                },
                y: {
                    beginAtZero: true,
                    ticks: { 
                        color: '#8b949e',
                        font: { size: 11 }
                    },
                    grid: { color: '#30363d' }
                }
            }
        }
    });
}

// Display Metadata Analysis
function displayMetadataAnalysis(metadata) {
    if (!metadata) return;
    
    const container = document.getElementById('metadataAnalysis');
    if (!container) return;
    
    const topKeywords = metadata.common_keywords || [];
    const topNgrams = metadata.top_ngrams || [];
    const hookStyles = metadata.hook_styles || {};
    const emojiUsage = (metadata.emoji_usage_frequency || 0) * 100;
    
    container.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
                <h4 class="font-bold mb-3" style="color: var(--text-primary);">Top Keywords</h4>
                <div class="flex flex-wrap gap-2">
                    ${metadata.common_keywords.slice(0, 15).map(keyword => 
                        `<span class="badge">${escapeHtml(keyword)}</span>`
                    ).join('')}
                </div>
            </div>
            <div>
                <h4 class="font-bold mb-3" style="color: var(--text-primary);">Hook Styles</h4>
                <div class="space-y-2">
                    ${Object.entries(metadata.hook_styles).map(([hook, count]) => 
                        `<div class="flex justify-between p-2 rounded" style="background-color: var(--dark-surface-hover);">
                            <span style="color: var(--text-secondary);">${hook.replace('_', ' ')}</span>
                            <span class="font-semibold" style="color: var(--youtube-red);">${count}</span>
                        </div>`
                    ).join('')}
                </div>
            </div>
        </div>
    `;
}

// Display Thumbnail Analysis
function displayThumbnailAnalysis(thumbnails) {
    if (!thumbnails) return;
    
    const container = document.getElementById('thumbnailAnalysis');
    if (!container) return;
    
    const dominantColors = thumbnails.dominant_colors || [];
    const facePresenceRate = (thumbnails.face_presence_rate || 0) * 100;
    const textDensity = thumbnails.text_density_avg || 0;
    const brightness = thumbnails.brightness_avg || 0;
    
    container.innerHTML = `
        <div class="space-y-4">
            <div>
                <h4 class="font-bold mb-2" style="color: var(--text-primary);">Dominant Colors</h4>
                <div class="flex gap-2">
                    ${dominantColors.length > 0
                        ? dominantColors.map(color => 
                            `<div class="w-16 h-16 rounded-lg shadow-lg border" style="background-color: ${escapeHtml(color)}; border-color: var(--dark-border);"></div>`
                        ).join('')
                        : '<p class="text-sm" style="color: var(--text-muted);">No color data available</p>'
                    }
                </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                    <h4 class="font-bold mb-2" style="color: var(--text-primary);">Face Presence</h4>
                    <p class="metric-value" style="color: var(--accent-blue);">${facePresenceRate.toFixed(0)}%</p>
                </div>
                <div>
                    <h4 class="font-bold mb-2" style="color: var(--text-primary);">Text Density</h4>
                    <p class="metric-value" style="color: var(--success-green);">${textDensity.toFixed(2)}</p>
                </div>
                <div>
                    <h4 class="font-bold mb-2" style="color: var(--text-primary);">Brightness</h4>
                    <p class="metric-value" style="color: var(--warning-yellow);">${brightness.toFixed(2)}</p>
                </div>
            </div>
        </div>
    `;
}

// Display Ranking Signals
function displayRankingSignals(signals) {
    if (!signals) return;
    
    const container = document.getElementById('rankingSignals');
    if (!container) return;
    
    const topPerformers = signals.top_performers_metadata_similarities || {};
    const commonWords = topPerformers.common_words || [];
    const avgTitleLength = topPerformers.avg_title_length || 0;
    const baselineViews = signals.baseline_views || 0;
    const publishTimes = signals.top_performers_publish_times || [];
    
    container.innerHTML = `
        <div class="linkedin-card p-6" style="background: linear-gradient(135deg, rgba(210, 153, 34, 0.1) 0%, rgba(210, 153, 34, 0.05) 100%);">
            <h4 class="font-bold mb-3" style="color: var(--text-primary);">Top Performers Patterns</h4>
            <div class="space-y-2">
                <p class="text-sm" style="color: var(--text-secondary);">
                    <strong style="color: var(--text-primary);">Common Words:</strong> 
                    ${commonWords.length > 0 ? commonWords.slice(0, 10).map(w => escapeHtml(w)).join(', ') : 'N/A'}
                </p>
                <p class="text-sm" style="color: var(--text-secondary);">
                    <strong style="color: var(--text-primary);">Avg Title Length:</strong> 
                    ${avgTitleLength > 0 ? avgTitleLength.toFixed(0) + ' characters' : 'N/A'}
                </p>
                <p class="text-sm" style="color: var(--text-secondary);">
                    <strong style="color: var(--text-primary);">Baseline Views:</strong> 
                    ${formatNumber(baselineViews)}
                </p>
                ${publishTimes.length > 0 ? `
                    <p class="text-sm" style="color: var(--text-secondary);">
                        <strong style="color: var(--text-primary);">Top Publish Times:</strong> 
                        ${publishTimes.slice(0, 5).map(t => escapeHtml(t)).join(', ')}
                    </p>
                ` : ''}
            </div>
        </div>
    `;
}

// UI Helper Functions
function showLoading() {
    document.getElementById('loadingState').classList.remove('hidden');
    document.getElementById('loadingStatus').textContent = 'Initializing analysis...';
}

function hideLoading() {
    document.getElementById('loadingState').classList.add('hidden');
}

function updateLoadingStatus(status) {
    const statusText = {
        'pending': 'Queued for analysis...',
        'processing': 'Analyzing channel data...',
        'completed': 'Analysis complete!'
    };
    document.getElementById('loadingStatus').textContent = statusText[status] || status;
}

function showError(message) {
    document.getElementById('errorState').classList.remove('hidden');
    document.getElementById('errorMessage').textContent = message;
}

function hideError() {
    document.getElementById('errorState').classList.add('hidden');
}

function showResults() {
    document.getElementById('resultsSection').classList.remove('hidden');
    document.getElementById('resultsSection').scrollIntoView({ behavior: 'smooth' });
    // Ensure general tab is active by default
    switchTab('general');
}

// Cleanup function to destroy all chart instances
function destroyAllCharts() {
    if (topicChartInstance) {
        topicChartInstance.destroy();
        topicChartInstance = null;
    }
    if (engagementChartInstance) {
        engagementChartInstance.destroy();
        engagementChartInstance = null;
    }
    if (shortsLongChartInstance) {
        shortsLongChartInstance.destroy();
        shortsLongChartInstance = null;
    }
    if (postingFrequencyChartInstance) {
        postingFrequencyChartInstance.destroy();
        postingFrequencyChartInstance = null;
    }
    if (weeklyPatternChartInstance) {
        weeklyPatternChartInstance.destroy();
        weeklyPatternChartInstance = null;
    }
}

// Tab switching function
function switchTab(tabName) {
    // Hide all tab contents
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.add('hidden');
    });
    
    // Remove active class from all tabs
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.classList.remove('active');
        btn.style.color = 'var(--text-secondary)';
        btn.style.borderBottomColor = 'transparent';
    });
    
    // Show selected tab content
    const selectedTab = document.getElementById(`tab-content-${tabName}`);
    if (selectedTab) {
        selectedTab.classList.remove('hidden');
    }
    
    // Add active class to selected tab button
    const selectedButton = document.getElementById(`tab-${tabName}`);
    if (selectedButton) {
        selectedButton.classList.add('active');
        selectedButton.style.color = 'var(--text-primary)';
        selectedButton.style.borderBottomColor = 'var(--youtube-red)';
    }
    
    currentTab = tabName;
    
    // Load data if switching to specific tabs
    if (tabName === 'insights') {
        loadChannelInsights();
    } else if (tabName === 'seo') {
        initializeSEOStudio();
    } else if (tabName === 'shorts') {
        loadShortVideos();
    } else if (tabName === 'growth') {
        loadGrowthAdvisor();
    } else if (tabName === 'schedule') {
        loadUploadSchedule();
    } else if (tabName === 'best-times') {
        loadBestUploadTimes();
    } else if (tabName === 'revenue') {
        loadRevenueIntelligence();
    } else if (tabName === 'performance') {
        loadPerformanceAnalytics();
    } else if (tabName === 'video-intelligence') {
        loadVideoIntelligence();
    } else if (tabName === 'niche-intelligence') {
        loadNicheIntelligence();
    } else if (tabName === 'monetization-modeling') {
        loadMonetizationModeling();
    } else if (tabName === 'geographic-intelligence') {
        loadGeographicIntelligence();
    } else if (tabName === 'risk-stability') {
        loadRiskStabilityAnalysis();
    } else if (tabName === 'competitive-intelligence') {
        loadCompetitiveIntelligence();
    } else if (tabName === 'advanced-modeling') {
        loadAdvancedModeling();
    }
}

// Load Channel Insights data
function loadChannelInsights() {
    if (!currentAnalysisResults) {
        // Try to reload results if not available
        if (currentJobId) {
            loadResults(currentJobId);
        }
        return;
    }
    
    updateGrowthBenchmark(currentAnalysisResults);
    updateNicheLeaderboard(currentAnalysisResults);
    updateContentCalendar(currentAnalysisResults);
}

// Update Growth Benchmark metrics
function updateGrowthBenchmark(results) {
    if (!results) return;
    
    const engagement = results.engagement || {};
    const shortsLong = results.shorts_vs_long || {};
    const ranking = results.ranking_signals || {};
    
    // Calculate engagement rate (average of like and comment rates)
    const avgEngagementRate = ((engagement.avg_like_rate || 0) + (engagement.avg_comment_rate || 0)) / 2;
    
    // Calculate view growth indicator (using baseline vs average)
    const baselineViews = ranking.baseline_views || 0;
    const avgViews = (shortsLong.shorts_avg_views || 0 + shortsLong.long_avg_views || 0) / 2;
    const viewGrowthPercent = baselineViews > 0 ? ((avgViews - baselineViews) / baselineViews * 100) : 0;
    
    // Industry benchmarks (typical YouTube metrics)
    const industryEngagementRate = 0.04; // 4% average
    const industryViewGrowth = 0; // Baseline
    
    // Calculate performance vs industry
    const engagementVsIndustry = ((avgEngagementRate - industryEngagementRate) / industryEngagementRate * 100);
    const viewGrowthVsIndustry = viewGrowthPercent;
    
    // Update UI
    const subscriberEl = document.getElementById('subscriberGrowth');
    const viewEl = document.getElementById('viewGrowth');
    const engagementEl = document.getElementById('engagementBenchmark');
    
    if (subscriberEl) {
        // For subscriber growth, we'll use consistency score as a proxy
        const consistency = (results.publishing_frequency?.upload_consistency_score || 0) * 100;
        subscriberEl.innerHTML = `<span style="color: ${consistency >= 70 ? 'var(--success-green)' : consistency >= 50 ? 'var(--warning-yellow)' : '#f85149'}">${consistency.toFixed(0)}%</span>`;
    }
    
    if (viewEl) {
        const color = viewGrowthVsIndustry >= 0 ? 'var(--success-green)' : '#f85149';
        const sign = viewGrowthVsIndustry >= 0 ? '+' : '';
        viewEl.innerHTML = `<span style="color: ${color}">${sign}${viewGrowthVsIndustry.toFixed(1)}%</span>`;
    }
    
    if (engagementEl) {
        const color = engagementVsIndustry >= 0 ? 'var(--success-green)' : '#f85149';
        const sign = engagementVsIndustry >= 0 ? '+' : '';
        engagementEl.innerHTML = `<span style="color: ${color}">${sign}${engagementVsIndustry.toFixed(1)}%</span>`;
    }
}

// Update Niche Leaderboard
function updateNicheLeaderboard(results) {
    if (!results) return;
    
    const container = document.getElementById('nicheLeaderboard');
    if (!container) return;
    
    const clusters = results.topic_clusters || [];
    const engagement = results.engagement || {};
    const ranking = results.ranking_signals || {};
    
    // Sort clusters by performance
    const sortedClusters = [...clusters].sort((a, b) => b.avg_views - a.avg_views);
    
    container.innerHTML = `
        <div class="space-y-4">
            <div class="linkedin-card p-6">
                <h4 class="font-semibold mb-4" style="color: var(--text-primary);">
                    <i class="fas fa-trophy mr-2" style="color: var(--warning-yellow);"></i>
                    Top Performing Content Clusters
                </h4>
                <div class="space-y-3">
                    ${sortedClusters.slice(0, 5).map((cluster, idx) => `
                        <div class="flex items-center justify-between p-4 rounded-lg" style="background-color: var(--dark-surface-hover); border: 1px solid var(--dark-border);">
                            <div class="flex items-center space-x-4">
                                <div class="w-10 h-10 rounded-full flex items-center justify-center font-bold" 
                                     style="background-color: ${idx === 0 ? 'rgba(210, 153, 34, 0.2)' : 'rgba(255, 0, 0, 0.2)'}; 
                                            color: ${idx === 0 ? 'var(--warning-yellow)' : 'var(--youtube-red)'};">
                                    ${idx + 1}
                                </div>
                                <div>
                                    <p class="font-semibold" style="color: var(--text-primary);">Cluster ${cluster.cluster_id + 1}</p>
                                    <p class="text-sm" style="color: var(--text-secondary);">
                                        ${cluster.topic_keywords.slice(0, 3).join(', ')}
                                    </p>
                                </div>
                            </div>
                            <div class="text-right">
                                <p class="font-bold" style="color: var(--accent-blue);">${formatNumber(cluster.avg_views)}</p>
                                <p class="text-xs" style="color: var(--text-muted);">avg views</p>
                            </div>
                        </div>
                    `).join('')}
                </div>
            </div>
            
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="linkedin-card p-4 text-center">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Overall Engagement</p>
                    <p class="text-2xl font-bold" style="color: var(--success-green);">
                        ${((engagement.avg_like_rate || 0) * 100).toFixed(2)}%
                    </p>
                </div>
                <div class="linkedin-card p-4 text-center">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Baseline Views</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">
                        ${formatNumber(ranking.baseline_views || 0)}
                    </p>
                </div>
                <div class="linkedin-card p-4 text-center">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Content Clusters</p>
                    <p class="text-2xl font-bold" style="color: var(--accent-blue);">
                        ${clusters.length}
                    </p>
                </div>
            </div>
        </div>
    `;
}

// Update Content Calendar
function updateContentCalendar(results) {
    if (!results) return;
    
    const frequency = results.publishing_frequency || {};
    const timing = results.upload_timing || {};
    
    // Create posting frequency chart
    createPostingFrequencyChart(frequency);
    
    // Create weekly pattern chart
    createWeeklyPatternChart(timing);
    
    // Create monthly calendar view
    createMonthlyCalendarView(timing, frequency);
}

// Create posting frequency chart
function createPostingFrequencyChart(frequency) {
    if (!ensureChartLoaded()) return;
    
    const container = document.getElementById('postingFrequencyChart');
    if (!container) return;
    
    // Destroy existing chart
    if (postingFrequencyChartInstance) {
        postingFrequencyChartInstance.destroy();
        postingFrequencyChartInstance = null;
    }
    
    // Remove existing canvas and overlay
    container.innerHTML = '<canvas></canvas>';
    const ctx = container.querySelector('canvas');
    if (!ctx) return;
    
    const avgPerWeek = frequency.avg_uploads_per_week || 0;
    const consistency = (frequency.upload_consistency_score || 0) * 100;
    
    postingFrequencyChartInstance = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Current Rate', 'Target Rate'],
            datasets: [{
                data: [avgPerWeek, Math.max(0, 7 - avgPerWeek)],
                backgroundColor: [
                    'rgba(255, 0, 0, 0.8)',
                    'rgba(48, 54, 61, 0.3)'
                ],
                borderColor: [
                    '#ff0000',
                    '#30363d'
                ],
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { 
                        color: '#8b949e',
                        padding: 15,
                        font: { size: 12 }
                    }
                },
                tooltip: {
                    backgroundColor: 'rgba(22, 27, 34, 0.95)',
                    titleColor: '#c9d1d9',
                    bodyColor: '#8b949e',
                    borderColor: '#30363d',
                    borderWidth: 1,
                    callbacks: {
                        label: function(context) {
                            return context.label + ': ' + context.parsed.toFixed(1) + ' videos/week';
                        }
                    }
                }
            }
        }
    });
    
    // Add text overlay
    container.style.position = 'relative';
    const overlay = document.createElement('div');
    overlay.className = 'absolute inset-0 flex items-center justify-center';
    overlay.style.pointerEvents = 'none';
    overlay.innerHTML = `
        <div class="text-center">
            <p class="text-3xl font-bold" style="color: var(--text-primary);">${avgPerWeek.toFixed(1)}</p>
            <p class="text-sm" style="color: var(--text-secondary);">videos/week</p>
            <p class="text-xs mt-2" style="color: var(--text-muted);">${consistency.toFixed(0)}% consistent</p>
        </div>
    `;
    container.appendChild(overlay);
}

// Create weekly pattern chart
function createWeeklyPatternChart(timing) {
    if (!ensureChartLoaded()) return;
    
    const container = document.getElementById('weeklyPatternChart');
    if (!container) return;
    
    // Destroy existing chart
    if (weeklyPatternChartInstance) {
        weeklyPatternChartInstance.destroy();
        weeklyPatternChartInstance = null;
    }
    
    // Remove existing canvas
    container.innerHTML = '<canvas></canvas>';
    const ctx = container.querySelector('canvas');
    if (!ctx) return;
    
    const bestDays = timing.best_upload_days || [];
    const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
    
    // Count uploads per day from heatmap
    const heatmap = timing.day_hour_heatmap_pkt || timing.day_hour_heatmap || {};
    const dayCounts = days.map(day => {
        const dayData = heatmap[day] || {};
        return Object.values(dayData).reduce((sum, count) => sum + (count || 0), 0);
    });
    
    weeklyPatternChartInstance = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: days.map(d => d.substring(0, 3)),
            datasets: [{
                label: 'Uploads',
                data: dayCounts,
                backgroundColor: days.map((day, idx) => 
                    bestDays.includes(day) 
                        ? 'rgba(255, 0, 0, 0.8)' 
                        : 'rgba(255, 0, 0, 0.4)'
                ),
                borderColor: '#0a66c2',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            aspectRatio: 1.5,
            plugins: {
                legend: { display: false },
                tooltip: {
                    backgroundColor: 'rgba(22, 27, 34, 0.95)',
                    titleColor: '#c9d1d9',
                    bodyColor: '#8b949e',
                    borderColor: '#30363d',
                    borderWidth: 1
                }
            },
            scales: {
                x: {
                    ticks: { 
                        color: '#8b949e',
                        font: { size: 11 }
                    },
                    grid: { color: '#30363d', display: false }
                },
                y: {
                    beginAtZero: true,
                    ticks: { 
                        color: '#8b949e',
                        font: { size: 11 },
                        stepSize: 1
                    },
                    grid: { color: '#30363d' }
                }
            }
        }
    });
}

// Create monthly calendar view
function createMonthlyCalendarView(timing, frequency) {
    const container = document.getElementById('monthlyCalendar');
    if (!container) return;
    
    const bestDays = timing.best_upload_days || [];
    const bestHours = timing.best_upload_hours || [];
    const avgPerWeek = frequency.avg_uploads_per_week || 0;
    
    container.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="linkedin-card p-6">
                <h5 class="font-semibold mb-4" style="color: var(--text-primary);">
                    <i class="fas fa-calendar-check mr-2" style="color: var(--youtube-red);"></i>
                    Recommended Schedule
                </h5>
                <div class="space-y-3">
                    <div>
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Best Days:</p>
                        <div class="flex flex-wrap gap-2">
                            ${bestDays.map(day => 
                                `<span class="badge badge-primary">${day}</span>`
                            ).join('')}
                        </div>
                    </div>
                    <div>
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Best Times (PKT):</p>
                        <div class="flex flex-wrap gap-2">
                            ${bestHours.slice(0, 3).map(hour => {
                                const hourStr = typeof hour === 'string' ? hour : hour.pkt || hour;
                                return `<span class="badge badge-primary">${hourStr}</span>`;
                            }).join('')}
                        </div>
                    </div>
                    <div>
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Target Frequency:</p>
                        <p class="text-lg font-bold" style="color: var(--accent-blue);">
                            ${avgPerWeek.toFixed(1)} videos per week
                        </p>
                    </div>
                </div>
            </div>
            
            <div class="linkedin-card p-6">
                <h5 class="font-semibold mb-4" style="color: var(--text-primary);">
                    <i class="fas fa-lightbulb mr-2" style="color: var(--warning-yellow);"></i>
                    Strategy Tips
                </h5>
                <ul class="space-y-2 text-sm" style="color: var(--text-secondary);">
                    <li class="flex items-start">
                        <i class="fas fa-check-circle mr-2 mt-1" style="color: var(--success-green);"></i>
                        <span>Post consistently on your best performing days</span>
                    </li>
                    <li class="flex items-start">
                        <i class="fas fa-check-circle mr-2 mt-1" style="color: var(--success-green);"></i>
                        <span>Maintain ${avgPerWeek.toFixed(1)} uploads per week for optimal growth</span>
                    </li>
                    <li class="flex items-start">
                        <i class="fas fa-check-circle mr-2 mt-1" style="color: var(--success-green);"></i>
                        <span>Schedule uploads during peak engagement hours</span>
                    </li>
                    <li class="flex items-start">
                        <i class="fas fa-check-circle mr-2 mt-1" style="color: var(--success-green);"></i>
                        <span>Use content calendar to plan ahead</span>
                    </li>
                </ul>
            </div>
        </div>
    `;
}

function hideResults() {
    document.getElementById('resultsSection').classList.add('hidden');
}

// Utility Functions
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toFixed(0);
}

// SEO Studio Functions
async function initializeSEOStudio() {
    // Show loading status
    const loadingStatus = document.getElementById('seoLoadingStatus');
    const channelAnalysis = document.getElementById('channelSEOAnalysis');
    
    if (loadingStatus) {
        loadingStatus.classList.remove('hidden');
    }
    if (channelAnalysis) {
        channelAnalysis.classList.add('hidden');
    }
    
    // Get job ID from URL if currentJobId is not set
    let jobId = currentJobId;
    if (!jobId) {
        const urlParams = new URLSearchParams(window.location.search);
        jobId = urlParams.get('job');
        if (jobId) {
            currentJobId = jobId;
        }
    }
    
    // Load SEO analysis from channel's top videos
    if (jobId) {
        try {
            const response = await fetch(`${API_BASE}/analysis/${jobId}/top-videos/seo-patterns`);
            if (response.ok) {
                const data = await response.json();
                displayChannelSEOAnalysis(data);
                
                if (loadingStatus) {
                    loadingStatus.classList.add('hidden');
                }
                if (channelAnalysis) {
                    channelAnalysis.classList.remove('hidden');
                }
            } else {
                // Get error details
                let errorMessage = 'Failed to load SEO analysis';
                try {
                    const errorData = await response.json();
                    errorMessage = errorData.detail || errorMessage;
                } catch (e) {
                    // Ignore JSON parse errors
                }
                
                console.error('SEO analysis error:', response.status, errorMessage);
                throw new Error(errorMessage);
            }
        } catch (error) {
            console.error('Could not load channel SEO analysis:', error);
            if (loadingStatus) {
                loadingStatus.innerHTML = `
                    <i class="fas fa-exclamation-circle text-3xl mb-4" style="color: #f85149;"></i>
                    <p class="text-lg" style="color: var(--text-primary);">Unable to load SEO analysis</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">${error.message || 'Please ensure a channel has been analyzed first'}</p>
                    <p class="text-xs mt-2" style="color: var(--text-muted);">Job ID: ${jobId || 'N/A'}</p>
                `;
            }
        }
    } else {
        if (loadingStatus) {
            loadingStatus.innerHTML = `
                <i class="fas fa-info-circle text-3xl mb-4" style="color: var(--youtube-red);"></i>
                <p class="text-lg" style="color: var(--text-primary);">No channel analysis found</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">Please analyze a channel first to see SEO insights</p>
            `;
        }
    }
    
}

// Display channel SEO analysis results
function displayChannelSEOAnalysis(data) {
    if (!data || !data.seo_analysis) return;
    
    const analysis = data.seo_analysis;
    const videos = data.videos || [];
    
    // Update average scores
    document.getElementById('avgOverallSEOScore').textContent = analysis.avg_seo_score.toFixed(1);
    document.getElementById('avgTitleScore').textContent = analysis.avg_title_score.toFixed(1);
    document.getElementById('avgDescriptionScore').textContent = analysis.avg_description_score.toFixed(1);
    document.getElementById('avgTagScore').textContent = analysis.avg_tag_score.toFixed(1);
    document.getElementById('videosAnalyzedCount').textContent = `${analysis.videos_analyzed} videos analyzed`;
    
    // Display top 30 videos with full details
    displayTopVideosList(videos);
    
    // Display best performing videos
    const bestContainer = document.getElementById('bestPerformingVideos');
    if (bestContainer && analysis.best_performing_videos) {
        bestContainer.innerHTML = analysis.best_performing_videos.map(video => `
            <div class="p-3 rounded-lg" style="background-color: var(--dark-surface-hover); border: 1px solid var(--success-green);">
                <p class="font-semibold text-sm mb-1" style="color: var(--text-primary);">${escapeHtml(video.title)}</p>
                <div class="flex items-center justify-between mt-2">
                    <span class="text-xs" style="color: var(--text-secondary);">SEO Score: <strong style="color: var(--success-green);">${video.seo_score.toFixed(1)}</strong></span>
                    <span class="text-xs" style="color: var(--text-muted);">${formatNumber(video.views)} views</span>
                </div>
            </div>
        `).join('');
    }
    
    // Display worst performing videos
    const worstContainer = document.getElementById('worstPerformingVideos');
    if (worstContainer && analysis.worst_performing_videos) {
        worstContainer.innerHTML = analysis.worst_performing_videos.map(video => `
            <div class="p-3 rounded-lg" style="background-color: var(--dark-surface-hover); border: 1px solid #f85149;">
                <p class="font-semibold text-sm mb-1" style="color: var(--text-primary);">${escapeHtml(video.title)}</p>
                <div class="flex items-center justify-between mt-2">
                    <span class="text-xs" style="color: var(--text-secondary);">SEO Score: <strong style="color: #f85149;">${video.seo_score.toFixed(1)}</strong></span>
                    <span class="text-xs" style="color: var(--text-muted);">${formatNumber(video.views)} views</span>
                </div>
            </div>
        `).join('');
    }
    
    // Display common issues
    if (analysis.common_issues) {
        const titleIssues = document.getElementById('commonTitleIssues');
        if (titleIssues) {
            titleIssues.innerHTML = analysis.common_issues.title.length > 0
                ? analysis.common_issues.title.map(issue => `
                    <div class="flex items-start space-x-2 p-2 rounded" style="background-color: var(--dark-surface-hover);">
                        <i class="fas fa-exclamation-circle mt-1" style="color: #f85149; font-size: 12px;"></i>
                        <p class="text-sm" style="color: var(--text-secondary);">${escapeHtml(issue)}</p>
                    </div>
                `).join('')
                : '<p class="text-sm" style="color: var(--text-muted);">No common title issues found</p>';
        }
        
        const descIssues = document.getElementById('commonDescriptionIssues');
        if (descIssues) {
            descIssues.innerHTML = analysis.common_issues.description.length > 0
                ? analysis.common_issues.description.map(issue => `
                    <div class="flex items-start space-x-2 p-2 rounded" style="background-color: var(--dark-surface-hover);">
                        <i class="fas fa-exclamation-circle mt-1" style="color: #f85149; font-size: 12px;"></i>
                        <p class="text-sm" style="color: var(--text-secondary);">${escapeHtml(issue)}</p>
                    </div>
                `).join('')
                : '<p class="text-sm" style="color: var(--text-muted);">No common description issues found</p>';
        }
        
        const tagIssues = document.getElementById('commonTagIssues');
        if (tagIssues) {
            tagIssues.innerHTML = analysis.common_issues.tags.length > 0
                ? analysis.common_issues.tags.map(issue => `
                    <div class="flex items-start space-x-2 p-2 rounded" style="background-color: var(--dark-surface-hover);">
                        <i class="fas fa-exclamation-circle mt-1" style="color: #f85149; font-size: 12px;"></i>
                        <p class="text-sm" style="color: var(--text-secondary);">${escapeHtml(issue)}</p>
                    </div>
                `).join('')
                : '<p class="text-sm" style="color: var(--text-muted);">No common tag issues found</p>';
        }
    }
    
    // Pre-fill recommended tags in custom form if available
    if (data.seo_patterns && data.seo_patterns.recommended_tags) {
        const tagsInput = document.getElementById('seoTags');
        if (tagsInput && !tagsInput.value) {
            tagsInput.value = data.seo_patterns.recommended_tags.join(', ');
        }
    }
}

// Display top 30 videos with full details
function displayTopVideosList(videos) {
    const container = document.getElementById('topVideosList');
    if (!container || !videos || videos.length === 0) {
        if (container) {
            container.innerHTML = '<p style="color: var(--text-muted);">No videos found</p>';
        }
        return;
    }
    
    container.innerHTML = videos.map((video, index) => {
        // Format upload time
        let uploadTime = 'N/A';
        let uploadDate = 'N/A';
        let uploadDay = 'N/A';
        let uploadHour = 'N/A';
        
        // Convert to Pakistan Time (PKT)
        const dateStr = video.published_at_datetime || video.published_at;
        if (dateStr) {
            try {
                const pubDate = new Date(dateStr);
                // Convert to Pakistan Time (Asia/Karachi = UTC+5)
                uploadDate = pubDate.toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'short', 
                    day: 'numeric',
                    timeZone: 'Asia/Karachi'
                });
                uploadDay = pubDate.toLocaleDateString('en-US', { 
                    weekday: 'long',
                    timeZone: 'Asia/Karachi'
                });
                uploadHour = pubDate.toLocaleTimeString('en-US', { 
                    hour: '2-digit', 
                    minute: '2-digit',
                    hour12: true,
                    timeZone: 'Asia/Karachi'
                });
                uploadTime = `${uploadDay}, ${uploadDate} at ${uploadHour} PKT`;
            } catch (e) {
                console.warn('Error formatting date:', e);
                uploadTime = dateStr;
            }
        }
        
        // Format duration
        const duration = formatDuration(video.duration_seconds || 0);
        
        // Get SEO score color
        const seoScore = video.seo_score || 0;
        const seoColor = seoScore >= 70 ? 'var(--success-green)' : seoScore >= 50 ? 'var(--warning-yellow)' : '#f85149';
        
        // Get ranking probability color
        const rankingProb = (video.ranking_probability || 0) * 100;
        const rankingColor = rankingProb >= 60 ? 'var(--success-green)' : rankingProb >= 40 ? 'var(--warning-yellow)' : '#f85149';
        
        // Truncate description
        const description = video.description || 'No description';
        const shortDescription = description.length > 200 ? description.substring(0, 200) + '...' : description;
        
        // Format tags
        const tags = Array.isArray(video.tags) ? video.tags : [];
        const tagsDisplay = tags.length > 0 ? tags.slice(0, 10).join(', ') : 'No tags';
        
        return `
            <div class="linkedin-card p-6 mb-4" style="border-left: 4px solid ${seoColor};">
                <div class="flex items-start space-x-4">
                    <div class="flex-shrink-0">
                        <div class="w-16 h-12 rounded bg-gray-700 flex items-center justify-center" style="background-color: var(--dark-surface-hover);">
                            ${video.thumbnail_url ? 
                                `<img src="${escapeHtml(video.thumbnail_url)}" alt="Thumbnail" class="w-full h-full object-cover rounded" onerror="this.style.display='none'">` :
                                `<i class="fas fa-video text-xl" style="color: var(--text-muted);"></i>`
                            }
                        </div>
                    </div>
                    <div class="flex-1 min-w-0">
                        <div class="flex items-start justify-between mb-2">
                            <div class="flex-1">
                                <div class="flex items-center space-x-2 mb-1">
                                    <span class="badge badge-primary">#${index + 1}</span>
                                    ${video.is_short ? '<span class="badge" style="background-color: rgba(255, 0, 0, 0.2); border-color: #ff0000; color: #ff0000;">SHORTS</span>' : ''}
                                </div>
                                <h4 class="font-bold text-lg mb-1" style="color: var(--text-primary);">
                                    ${escapeHtml(video.title || 'Untitled Video')}
                                </h4>
                            </div>
                            <div class="text-right ml-4">
                                <p class="text-2xl font-bold mb-1" style="color: ${seoColor};">
                                    ${seoScore.toFixed(1)}
                                </p>
                                <p class="text-xs" style="color: var(--text-muted);">SEO Score</p>
                            </div>
                        </div>
                        
                        <p class="text-sm mb-3" style="color: var(--text-secondary); line-height: 1.6;">
                            ${escapeHtml(shortDescription)}
                        </p>
                        
                        <div class="grid grid-cols-2 md:grid-cols-4 gap-4 mb-3">
                            <div>
                                <p class="text-xs mb-1" style="color: var(--text-muted);">Views</p>
                                <p class="font-semibold" style="color: var(--text-primary);">
                                    ${formatNumber(video.view_count || 0)}
                                </p>
                            </div>
                            <div>
                                <p class="text-xs mb-1" style="color: var(--text-muted);">Engagement</p>
                                <p class="font-semibold" style="color: var(--text-primary);">
                                    ${(video.engagement_rate || 0).toFixed(2)}%
                                </p>
                            </div>
                            <div>
                                <p class="text-xs mb-1" style="color: var(--text-muted);">Upload Time</p>
                                <p class="font-semibold text-xs" style="color: var(--text-primary);">
                                    ${uploadDay}<br/>
                                    ${uploadDate}<br/>
                                    <span style="color: var(--youtube-red);">${uploadHour}</span>
                                </p>
                            </div>
                            <div>
                                <p class="text-xs mb-1" style="color: var(--text-muted);">Ranking Potential</p>
                                <p class="font-semibold" style="color: ${rankingColor};">
                                    ${rankingProb.toFixed(1)}%
                                </p>
                            </div>
                        </div>
                        
                        <div class="grid grid-cols-3 gap-4 mb-3 pt-3" style="border-top: 1px solid var(--dark-border);">
                            <div>
                                <p class="text-xs mb-1" style="color: var(--text-muted);">Title Score</p>
                                <p class="font-semibold text-sm" style="color: var(--success-green);">
                                    ${(video.title_score || 0).toFixed(1)}
                                </p>
                            </div>
                            <div>
                                <p class="text-xs mb-1" style="color: var(--text-muted);">Description Score</p>
                                <p class="font-semibold text-sm" style="color: var(--accent-blue);">
                                    ${(video.description_score || 0).toFixed(1)}
                                </p>
                            </div>
                            <div>
                                <p class="text-xs mb-1" style="color: var(--text-muted);">Tag Score</p>
                                <p class="font-semibold text-sm" style="color: var(--warning-yellow);">
                                    ${(video.tag_score || 0).toFixed(1)}
                                </p>
                            </div>
                        </div>
                        
                        <div class="pt-3" style="border-top: 1px solid var(--dark-border);">
                            <p class="text-xs mb-2" style="color: var(--text-muted);">Tags:</p>
                            <p class="text-xs" style="color: var(--text-secondary);">
                                ${escapeHtml(tagsDisplay)}${tags.length > 10 ? '...' : ''}
                            </p>
                        </div>
                        
                        <div class="flex items-center space-x-4 mt-3 pt-3" style="border-top: 1px solid var(--dark-border);">
                            <a href="https://youtube.com/watch?v=${escapeHtml(video.id)}" 
                               target="_blank" 
                               class="text-xs flex items-center space-x-1"
                               style="color: var(--youtube-red);">
                                <i class="fas fa-external-link-alt"></i>
                                <span>Watch on YouTube</span>
                            </a>
                            <span class="text-xs" style="color: var(--text-muted);">
                                <i class="fas fa-clock mr-1"></i>${duration}
                            </span>
                            <span class="text-xs" style="color: var(--text-muted);">
                                <i class="fas fa-thumbs-up mr-1"></i>${formatNumber(video.like_count || 0)}
                            </span>
                            <span class="text-xs" style="color: var(--text-muted);">
                                <i class="fas fa-comments mr-1"></i>${formatNumber(video.comment_count || 0)}
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Format duration in seconds to readable format
function formatDuration(seconds) {
    if (!seconds || seconds === 0) return 'N/A';
    
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    
    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    } else {
        return `${minutes}:${secs.toString().padStart(2, '0')}`;
    }
}

// Display SEO patterns from channel's top videos
function displayChannelSEOPatterns(patterns) {
    if (!patterns) return;
    
    // Pre-fill recommended tags
    if (patterns.recommended_tags && patterns.recommended_tags.length > 0) {
        const tagsInput = document.getElementById('seoTags');
        if (tagsInput && !tagsInput.value) {
            tagsInput.value = patterns.recommended_tags.join(', ');
        }
    }
    
    // Display SEO insights panel
    const seoForm = document.getElementById('seoAnalysisForm');
    if (seoForm && patterns.top_performer_patterns) {
        const insightsPanel = document.createElement('div');
        insightsPanel.className = 'linkedin-card p-6 mb-6 fade-in';
        insightsPanel.innerHTML = `
            <h3 class="section-title mb-4">
                <i class="fas fa-chart-bar mr-2" style="color: var(--youtube-red);"></i>
                SEO Patterns from Your Top 30 Videos
            </h3>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                    <p class="text-xs mb-1" style="color: var(--text-secondary);">Avg Title Length</p>
                    <p class="text-xl font-bold" style="color: var(--youtube-red);">${patterns.avg_title_length.toFixed(0)} chars</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                    <p class="text-xs mb-1" style="color: var(--text-secondary);">Avg Description Length</p>
                    <p class="text-xl font-bold" style="color: var(--success-green);">${patterns.avg_description_length.toFixed(0)} chars</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                    <p class="text-xs mb-1" style="color: var(--text-secondary);">Recommended Tags</p>
                    <p class="text-xl font-bold" style="color: var(--accent-blue);">${patterns.recommended_tags?.length || 0}</p>
                </div>
            </div>
            ${patterns.top_performer_patterns?.common_keywords ? `
                <div class="mt-4">
                    <p class="text-sm font-semibold mb-2" style="color: var(--text-primary);">Common Keywords in Top Performers:</p>
                    <div class="flex flex-wrap gap-2">
                        ${patterns.top_performer_patterns.common_keywords.map(kw => 
                            `<span class="badge badge-primary">${escapeHtml(kw)}</span>`
                        ).join('')}
                    </div>
                </div>
            ` : ''}
        `;
        seoForm.parentNode.insertBefore(insightsPanel, seoForm);
    }
}

async function handleSEOAnalysis(e) {
    e.preventDefault();
    
    const keyword = document.getElementById('seoKeyword').value.trim();
    const title = document.getElementById('seoTitle').value.trim();
    const description = document.getElementById('seoDescription').value.trim();
    const tagsInput = document.getElementById('seoTags').value.trim();
    const tags = tagsInput.split(',').map(t => t.trim()).filter(t => t);
    
    if (!keyword || !title || !description || tags.length === 0) {
        showError('Please fill in all required fields');
        return;
    }
    
    // Get channel ID from current analysis if available
    const channelId = currentAnalysisResults?.channel_id || null;
    
    showLoading();
    hideError();
    
    try {
        const response = await fetch(`${API_BASE}/seo-studio/analyze-sync`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                title: title,
                description: description,
                tags: tags,
                target_keyword: keyword,
                region: 'US',
                channel_id: channelId
            }),
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'SEO analysis failed');
        }
        
        const result = await response.json();
        displaySEOResults(result);
        hideLoading();
        
    } catch (error) {
        showError('SEO analysis failed: ' + error.message);
        hideLoading();
    }
}

function displaySEOResults(result) {
    const resultsSection = document.getElementById('seoResultsSection');
    if (!resultsSection) return;
    
    resultsSection.classList.remove('hidden');
    resultsSection.scrollIntoView({ behavior: 'smooth' });
    
    // Update scores
    document.getElementById('overallSEOScore').textContent = result.seo_score.toFixed(1);
    document.getElementById('titleScore').textContent = result.title_score.toFixed(1);
    document.getElementById('descriptionScore').textContent = result.description_score.toFixed(1);
    document.getElementById('tagScore').textContent = result.tag_score.toFixed(1);
    
    // Update ranking probability
    const probability = (result.ranking_probability * 100).toFixed(1);
    document.getElementById('rankingProbability').textContent = `${probability}%`;
    document.getElementById('rankingTier').textContent = result.ranking_tier + ' - ' + (result.ranking_prediction?.tier_description || '');
    
    // Display ranking factors
    const factorsContainer = document.getElementById('rankingFactors');
    if (factorsContainer && result.ranking_prediction?.factors) {
        const factors = result.ranking_prediction.factors;
        factorsContainer.innerHTML = `
            <div class="space-y-2">
                <div class="flex justify-between text-sm">
                    <span style="color: var(--text-secondary);">SEO Contribution:</span>
                    <span style="color: var(--text-primary);">${(factors.seo_contribution * 100).toFixed(1)}%</span>
                </div>
                <div class="flex justify-between text-sm">
                    <span style="color: var(--text-secondary);">Opportunity:</span>
                    <span style="color: var(--text-primary);">${(factors.opportunity_contribution * 100).toFixed(1)}%</span>
                </div>
                <div class="flex justify-between text-sm">
                    <span style="color: var(--text-secondary);">Channel Authority:</span>
                    <span style="color: var(--text-primary);">${(factors.channel_authority_contribution * 100).toFixed(1)}%</span>
                </div>
                <div class="flex justify-between text-sm">
                    <span style="color: var(--text-secondary);">CTR Strength:</span>
                    <span style="color: var(--text-primary);">${(factors.ctr_contribution * 100).toFixed(1)}%</span>
                </div>
            </div>
        `;
    }
    
    // Display checklist
    const checklistContainer = document.getElementById('seoChecklist');
    if (checklistContainer && result.checklist) {
        checklistContainer.innerHTML = result.checklist.map(item => {
            const statusIcon = item.status ? 'fa-check-circle' : 'fa-times-circle';
            const statusColor = item.status ? 'var(--success-green)' : '#f85149';
            const priorityColor = item.priority === 'high' ? '#f85149' : item.priority === 'medium' ? 'var(--warning-yellow)' : 'var(--text-secondary)';
            
            return `
                <div class="flex items-start space-x-3 p-3 rounded-lg" style="background-color: var(--dark-surface-hover); border: 1px solid var(--dark-border);">
                    <i class="fas ${statusIcon} mt-1" style="color: ${statusColor};"></i>
                    <div class="flex-1">
                        <div class="flex items-center space-x-2">
                            <p class="font-semibold" style="color: var(--text-primary);">${escapeHtml(item.item)}</p>
                            <span class="badge" style="background-color: rgba(248, 81, 73, 0.2); border-color: ${priorityColor}; color: ${priorityColor}; font-size: 10px;">
                                ${item.priority}
                            </span>
                        </div>
                        <p class="text-xs mt-1" style="color: var(--text-muted);">${escapeHtml(item.tip)}</p>
                    </div>
                </div>
            `;
        }).join('');
    }
    
    // Display suggestions
    if (result.improvements) {
        const titleSuggestions = document.getElementById('titleSuggestions');
        if (titleSuggestions) {
            titleSuggestions.innerHTML = result.improvements.title?.map(s => 
                `<p class="text-sm flex items-start" style="color: var(--text-secondary);">
                    <i class="fas fa-arrow-right mr-2 mt-1" style="color: var(--youtube-red);"></i>
                    ${escapeHtml(s)}
                </p>`
            ).join('') || '<p class="text-sm" style="color: var(--text-muted);">No suggestions</p>';
        }
        
        const descSuggestions = document.getElementById('descriptionSuggestions');
        if (descSuggestions) {
            descSuggestions.innerHTML = result.improvements.description?.map(s => 
                `<p class="text-sm flex items-start" style="color: var(--text-secondary);">
                    <i class="fas fa-arrow-right mr-2 mt-1" style="color: var(--youtube-red);"></i>
                    ${escapeHtml(s)}
                </p>`
            ).join('') || '<p class="text-sm" style="color: var(--text-muted);">No suggestions</p>';
        }
        
        const tagSuggestions = document.getElementById('tagSuggestions');
        if (tagSuggestions) {
            tagSuggestions.innerHTML = result.improvements.tags?.map(s => 
                `<p class="text-sm flex items-start" style="color: var(--text-secondary);">
                    <i class="fas fa-arrow-right mr-2 mt-1" style="color: var(--youtube-red);"></i>
                    ${escapeHtml(s)}
                </p>`
            ).join('') || '<p class="text-sm" style="color: var(--text-muted);">No suggestions</p>';
        }
    }
    
    // Display optimized versions
    document.getElementById('suggestedTitle').textContent = result.suggested_title || '-';
    document.getElementById('optimizedDescription').textContent = result.optimized_description || '-';
    
    const recommendedTagsContainer = document.getElementById('recommendedTags');
    if (recommendedTagsContainer && result.recommended_tags) {
        recommendedTagsContainer.innerHTML = result.recommended_tags.map(tag => 
            `<span class="badge badge-primary">${escapeHtml(tag)}</span>`
        ).join('');
    }
    
    // Pre-fill A/B test with current title
    document.getElementById('abTitleA').value = document.getElementById('seoTitle').value;
}

async function runABTest() {
    const titleA = document.getElementById('abTitleA').value.trim();
    const titleB = document.getElementById('abTitleB').value.trim();
    const description = document.getElementById('seoDescription').value.trim();
    const tagsInput = document.getElementById('seoTags').value.trim();
    const tags = tagsInput.split(',').map(t => t.trim()).filter(t => t);
    const keyword = document.getElementById('seoKeyword').value.trim();
    const channelId = currentAnalysisResults?.channel_id || null;
    
    if (!titleA || !titleB || !keyword) {
        showError('Please fill in both titles and keyword');
        return;
    }
    
    showLoading();
    
    try {
        const response = await fetch(`${API_BASE}/seo-studio/ab-test`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                title_a: titleA,
                title_b: titleB,
                description: description,
                tags: tags,
                target_keyword: keyword,
                region: 'US',
                channel_id: channelId
            }),
        });
        
        if (!response.ok) {
            const error = await response.json();
            throw new Error(error.detail || 'A/B test failed');
        }
        
        const result = await response.json();
        displayABTestResults(result);
        hideLoading();
        
    } catch (error) {
        showError('A/B test failed: ' + error.message);
        hideLoading();
    }
}

function displayABTestResults(result) {
    const container = document.getElementById('abTestResults');
    if (!container) return;
    
    container.classList.remove('hidden');
    
    const winnerColor = result.winner === 'A' ? 'var(--success-green)' : 'var(--youtube-red)';
    
    container.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="linkedin-card p-6 ${result.winner === 'A' ? 'ring-2' : ''}" style="${result.winner === 'A' ? `border-color: ${winnerColor};` : ''}">
                <div class="flex items-center justify-between mb-4">
                    <h4 class="font-bold" style="color: var(--text-primary);">Version A</h4>
                    ${result.winner === 'A' ? `<span class="badge" style="background-color: rgba(63, 185, 80, 0.2); border-color: var(--success-green); color: var(--success-green);">Winner</span>` : ''}
                </div>
                <p class="mb-4 font-semibold" style="color: var(--text-primary);">${escapeHtml(result.version_a.title)}</p>
                <div class="space-y-2 text-sm">
                    <div class="flex justify-between">
                        <span style="color: var(--text-secondary);">SEO Score:</span>
                        <span style="color: var(--text-primary);">${result.version_a.seo_score.toFixed(1)}</span>
                    </div>
                    <div class="flex justify-between">
                        <span style="color: var(--text-secondary);">CTR Estimate:</span>
                        <span style="color: var(--text-primary);">${result.version_a.ctr_estimate.toFixed(1)}%</span>
                    </div>
                    <div class="flex justify-between">
                        <span style="color: var(--text-secondary);">Ranking Probability:</span>
                        <span style="color: var(--text-primary);">${(result.version_a.ranking_probability * 100).toFixed(1)}%</span>
                    </div>
                </div>
            </div>
            <div class="linkedin-card p-6 ${result.winner === 'B' ? 'ring-2' : ''}" style="${result.winner === 'B' ? `border-color: ${winnerColor};` : ''}">
                <div class="flex items-center justify-between mb-4">
                    <h4 class="font-bold" style="color: var(--text-primary);">Version B</h4>
                    ${result.winner === 'B' ? `<span class="badge" style="background-color: rgba(63, 185, 80, 0.2); border-color: var(--success-green); color: var(--success-green);">Winner</span>` : ''}
                </div>
                <p class="mb-4 font-semibold" style="color: var(--text-primary);">${escapeHtml(result.version_b.title)}</p>
                <div class="space-y-2 text-sm">
                    <div class="flex justify-between">
                        <span style="color: var(--text-secondary);">SEO Score:</span>
                        <span style="color: var(--text-primary);">${result.version_b.seo_score.toFixed(1)}</span>
                    </div>
                    <div class="flex justify-between">
                        <span style="color: var(--text-secondary);">CTR Estimate:</span>
                        <span style="color: var(--text-primary);">${result.version_b.ctr_estimate.toFixed(1)}%</span>
                    </div>
                    <div class="flex justify-between">
                        <span style="color: var(--text-secondary);">Ranking Probability:</span>
                        <span style="color: var(--text-primary);">${(result.version_b.ranking_probability * 100).toFixed(1)}%</span>
                    </div>
                </div>
            </div>
        </div>
        <div class="mt-6 p-4 rounded-lg" style="background-color: rgba(255, 0, 0, 0.1); border: 1px solid var(--youtube-red);">
            <p class="font-semibold mb-2" style="color: var(--text-primary);">Recommendation:</p>
            <p style="color: var(--text-secondary);">${escapeHtml(result.recommendation)}</p>
        </div>
    `;
}

function clearSEOForm() {
    document.getElementById('seoAnalysisForm').reset();
    document.getElementById('seoResultsSection').classList.add('hidden');
    document.getElementById('titleCharCount').textContent = '0 / 65 characters (optimal: 50-65)';
    document.getElementById('descCharCount').textContent = '0 characters (minimum: 200 recommended)';
}

// Load Keyword Explorer data
async function loadKeywordExplorer() {
    if (!currentAnalysisResults) {
        // Try to reload results if not available
        if (currentJobId) {
            await loadResults(currentJobId);
        }
        return;
    }
    
    // Load keyword insights from top 30 videos
    if (currentJobId) {
        try {
            const response = await fetch(`${API_BASE}/analysis/${currentJobId}/top-videos/keywords`);
            if (response.ok) {
                const data = await response.json();
                displayChannelKeywordInsights(data.keyword_insights);
            }
        } catch (error) {
            console.warn('Could not load channel keyword insights:', error);
        }
    }
    
    updateKeywordResearch(currentAnalysisResults);
    updateTrendingTags(currentAnalysisResults);
    updateLongTailKeywords(currentAnalysisResults);
    updateCompetitorAnalysis(currentAnalysisResults);
}

// Display keyword insights from channel's top videos
function displayChannelKeywordInsights(insights) {
    if (!insights) return;
    
    // Update keyword research section with channel insights
    const container = document.getElementById('keywordList');
    if (container && insights.top_keywords) {
        const topKeywords = insights.top_keywords.slice(0, 20);
        const keywordsHTML = topKeywords.map((kw, idx) => `
            <div class="flex items-center justify-between p-3 rounded-lg mb-2" style="background-color: var(--dark-surface-hover); border: 1px solid var(--dark-border);">
                <div class="flex items-center space-x-3">
                    <span class="badge badge-primary">#${idx + 1}</span>
                    <span class="font-semibold" style="color: var(--text-primary);">${escapeHtml(kw.keyword)}</span>
                </div>
                <div class="text-right">
                    <p class="text-sm font-semibold" style="color: var(--youtube-red);">${kw.count}x</p>
                    <p class="text-xs" style="color: var(--text-muted);">${(kw.frequency * 100).toFixed(1)}%</p>
                </div>
            </div>
        `).join('');
        
        container.innerHTML = `
            <div class="linkedin-card p-6">
                <h4 class="font-semibold mb-4" style="color: var(--text-primary);">
                    <i class="fas fa-list-ol mr-2" style="color: var(--youtube-red);"></i>
                    Top Keywords from Channel's Best Videos (${insights.total_videos_analyzed} videos analyzed)
                </h4>
                ${keywordsHTML}
            </div>
        `;
    }
    
    // Display high-performing keywords
    if (insights.high_performing_keywords && insights.high_performing_keywords.length > 0) {
        const highPerfContainer = document.getElementById('trendingTagsList');
        if (highPerfContainer) {
            const highPerfHTML = insights.high_performing_keywords.slice(0, 15).map(kw => `
                <div class="flex items-center justify-between p-3 rounded-lg mb-2" style="background-color: var(--dark-surface-hover); border: 1px solid var(--success-green);">
                    <div>
                        <p class="font-semibold" style="color: var(--text-primary);">${escapeHtml(kw.keyword)}</p>
                        <p class="text-xs" style="color: var(--text-muted);">${escapeHtml(kw.video_title)}</p>
                    </div>
                    <div class="text-right">
                        <p class="text-sm font-semibold" style="color: var(--success-green);">${formatNumber(kw.video_views)} views</p>
                    </div>
                </div>
            `).join('');
            
            highPerfContainer.innerHTML = `
                <div class="linkedin-card p-6">
                    <h4 class="font-semibold mb-4" style="color: var(--text-primary);">
                        <i class="fas fa-fire mr-2" style="color: var(--success-green);"></i>
                        High-Performing Keywords (from top 10 videos)
                    </h4>
                    ${highPerfHTML}
                </div>
            `;
        }
    }
}

// Update Keyword Research Section
function updateKeywordResearch(results) {
    if (!results || !results.metadata) return;
    
    const metadata = results.metadata || {};
    const keywords = metadata.common_keywords || [];
    const ngrams = metadata.top_ngrams || [];
    
    // Update stats
    document.getElementById('topKeywordsCount').textContent = keywords.length;
    const avgLength = keywords.length > 0 
        ? (keywords.reduce((sum, k) => sum + k.length, 0) / keywords.length).toFixed(0)
        : '0';
    document.getElementById('avgKeywordLength').textContent = avgLength;
    document.getElementById('keywordDiversity').textContent = keywords.length;
    
    // Display top keywords
    const container = document.getElementById('keywordList');
    if (!container) return;
    
    container.innerHTML = `
        <div class="linkedin-card p-6">
            <h4 class="font-semibold mb-4" style="color: var(--text-primary);">
                <i class="fas fa-list-ol mr-2" style="color: var(--youtube-red);"></i>
                Top Keywords by Frequency
            </h4>
            <div class="flex flex-wrap gap-2 mb-6">
                ${keywords.slice(0, 30).map((keyword, idx) => {
                    const intensity = idx < 10 ? 'high' : idx < 20 ? 'medium' : 'low';
                    const color = intensity === 'high' 
                        ? 'var(--youtube-red)' 
                        : intensity === 'medium' 
                            ? 'var(--accent-blue)' 
                            : 'var(--text-secondary)';
                    return `<span class="badge" style="background-color: rgba(255, 0, 0, ${1 - idx * 0.03}); border-color: ${color}; color: ${color}; font-weight: ${intensity === 'high' ? '600' : '400'};">
                        ${escapeHtml(keyword)} <span style="opacity: 0.7;">(${idx + 1})</span>
                    </span>`;
                }).join('')}
            </div>
            
            <h4 class="font-semibold mb-4 mt-6" style="color: var(--text-primary);">
                <i class="fas fa-code mr-2" style="color: var(--success-green);"></i>
                Top N-grams (Phrases)
            </h4>
            <div class="space-y-2">
                ${ngrams.slice(0, 15).map(ngram => `
                    <div class="flex items-center justify-between p-3 rounded-lg" style="background-color: var(--dark-surface-hover); border: 1px solid var(--dark-border);">
                        <div>
                            <p class="font-semibold" style="color: var(--text-primary);">${escapeHtml(ngram.phrase)}</p>
                            <p class="text-xs" style="color: var(--text-muted);">
                                Used in ${ngram.count} video${ngram.count !== 1 ? 's' : ''} 
                                (${(ngram.frequency * 100).toFixed(1)}% of videos)
                            </p>
                        </div>
                        <span class="badge badge-primary">${ngram.count}x</span>
                    </div>
                `).join('')}
            </div>
        </div>
    `;
}

// Update Trending Tags Section
function updateTrendingTags(results) {
    if (!results || !results.metadata) return;
    
    const metadata = results.metadata || {};
    const keywords = metadata.common_keywords || [];
    const ngrams = metadata.top_ngrams || [];
    
    // Combine keywords and ngrams for trending tags
    const trendingTags = [
        ...keywords.slice(0, 20),
        ...ngrams.slice(0, 10).map(n => n.phrase)
    ];
    
    const container = document.getElementById('trendingTagsList');
    if (!container) return;
    
    container.innerHTML = trendingTags.slice(0, 30).map((tag, idx) => {
        const isHot = idx < 10;
        return `<span class="badge ${isHot ? 'badge-primary' : ''}" 
                     style="${isHot ? 'background-color: rgba(248, 81, 73, 0.2); border-color: #f85149; color: #f85149;' : ''} 
                            font-weight: ${isHot ? '600' : '400'};">
            <i class="fas fa-fire mr-1" style="${isHot ? 'display: inline;' : 'display: none;'}"></i>
            ${escapeHtml(tag)}
        </span>`;
    }).join('');
}

// Update Long-tail Keywords Section
function updateLongTailKeywords(results) {
    if (!results || !results.metadata) return;
    
    const metadata = results.metadata || {};
    const ngrams = metadata.top_ngrams || [];
    
    // Filter for longer phrases (3+ words) as long-tail keywords
    const longTailKeywords = ngrams.filter(ngram => {
        const wordCount = ngram.phrase.split(' ').length;
        return wordCount >= 3;
    }).slice(0, 20);
    
    const container = document.getElementById('longTailKeywordsList');
    if (!container) return;
    
    if (longTailKeywords.length === 0) {
        container.innerHTML = `
            <div class="text-center py-8" style="color: var(--text-muted);">
                <i class="fas fa-info-circle text-2xl mb-2"></i>
                <p>No long-tail keywords found. Try analyzing more videos with longer titles.</p>
            </div>
        `;
        return;
    }
    
    container.innerHTML = `
        <div class="space-y-3">
            ${longTailKeywords.map((keyword, idx) => {
                const wordCount = keyword.phrase.split(' ').length;
                const difficulty = wordCount >= 5 ? 'Low' : wordCount >= 4 ? 'Medium' : 'High';
                const difficultyColor = difficulty === 'Low' 
                    ? 'var(--success-green)' 
                    : difficulty === 'Medium' 
                        ? 'var(--warning-yellow)' 
                        : '#f85149';
                
                return `
                    <div class="linkedin-card p-4">
                        <div class="flex items-center justify-between">
                            <div class="flex-1">
                                <p class="font-semibold mb-1" style="color: var(--text-primary);">
                                    ${escapeHtml(keyword.phrase)}
                                </p>
                                <div class="flex items-center space-x-4 text-xs" style="color: var(--text-secondary);">
                                    <span><i class="fas fa-eye mr-1"></i>Used ${keyword.count}x</span>
                                    <span><i class="fas fa-chart-line mr-1"></i>${(keyword.frequency * 100).toFixed(1)}% frequency</span>
                                    <span><i class="fas fa-tag mr-1"></i>${wordCount} words</span>
                                </div>
                            </div>
                            <div class="ml-4 text-right">
                                <span class="badge" style="background-color: rgba(255, 0, 0, 0.2); border-color: ${difficultyColor}; color: ${difficultyColor};">
                                    ${difficulty} Competition
                                </span>
                            </div>
                        </div>
                    </div>
                `;
            }).join('')}
        </div>
    `;
}

// Update Competitor Analysis Section
function updateCompetitorAnalysis(results) {
    if (!results) return;
    
    const metadata = results.metadata || {};
    const ranking = results.ranking_signals || {};
    const clusters = results.topic_clusters || [];
    
    // Top performing keywords (from top performers)
    const topPerformersMetadata = ranking.top_performers_metadata_similarities || {};
    const commonWords = topPerformersMetadata.common_words || [];
    
    // Keyword patterns from metadata
    const hookStyles = metadata.hook_styles || {};
    const topNgrams = metadata.top_ngrams || [];
    
    // Update top performing keywords
    const topPerformingContainer = document.getElementById('topPerformingKeywords');
    if (topPerformingContainer) {
        topPerformingContainer.innerHTML = commonWords.length > 0 
            ? commonWords.slice(0, 10).map((word, idx) => `
                <div class="flex items-center justify-between p-2 rounded" style="background-color: var(--dark-surface-hover);">
                    <span class="text-sm" style="color: var(--text-primary);">
                        <span class="font-bold" style="color: var(--youtube-red);">#${idx + 1}</span> ${escapeHtml(word)}
                    </span>
                    <span class="badge badge-primary">Top 10%</span>
                </div>
            `).join('')
            : '<p class="text-sm" style="color: var(--text-muted);">Analyzing top performers...</p>';
    }
    
    // Update keyword patterns
    const patternsContainer = document.getElementById('keywordPatterns');
    if (patternsContainer) {
        const patterns = Object.entries(hookStyles).sort((a, b) => b[1] - a[1]).slice(0, 8);
        patternsContainer.innerHTML = patterns.length > 0
            ? patterns.map(([pattern, count]) => `
                <div class="flex items-center justify-between p-2 rounded" style="background-color: var(--dark-surface-hover);">
                    <span class="text-sm capitalize" style="color: var(--text-primary);">
                        ${pattern.replace(/_/g, ' ')}
                    </span>
                    <span class="badge" style="background-color: rgba(255, 0, 0, 0.2); color: var(--accent-blue);">
                        ${count}x
                    </span>
                </div>
            `).join('')
            : '<p class="text-sm" style="color: var(--text-muted);">No patterns detected</p>';
    }
    
    // Update keyword metrics
    const metricsContainer = document.getElementById('keywordMetrics');
    if (metricsContainer) {
        const avgTitleLength = metadata.title_length_stats?.mean || 0;
        const keywordCount = metadata.common_keywords?.length || 0;
        const ngramCount = metadata.top_ngrams?.length || 0;
        const emojiUsage = (metadata.emoji_usage_frequency || 0) * 100;
        
        metricsContainer.innerHTML = `
            <div class="text-center p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                <p class="text-xs mb-1" style="color: var(--text-secondary);">Avg Title Length</p>
                <p class="text-xl font-bold" style="color: var(--youtube-red);">${avgTitleLength.toFixed(0)}</p>
                <p class="text-xs mt-1" style="color: var(--text-muted);">characters</p>
            </div>
            <div class="text-center p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                <p class="text-xs mb-1" style="color: var(--text-secondary);">Unique Keywords</p>
                <p class="text-xl font-bold" style="color: var(--success-green);">${keywordCount}</p>
                <p class="text-xs mt-1" style="color: var(--text-muted);">identified</p>
            </div>
            <div class="text-center p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                <p class="text-xs mb-1" style="color: var(--text-secondary);">Key Phrases</p>
                <p class="text-xl font-bold" style="color: var(--accent-blue);">${ngramCount}</p>
                <p class="text-xs mt-1" style="color: var(--text-muted);">n-grams</p>
            </div>
            <div class="text-center p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                <p class="text-xs mb-1" style="color: var(--text-secondary);">Emoji Usage</p>
                <p class="text-xl font-bold" style="color: var(--warning-yellow);">${emojiUsage.toFixed(1)}%</p>
                <p class="text-xs mt-1" style="color: var(--text-muted);">of titles</p>
            </div>
        `;
    }
}

// Short Videos Tab Functions
let allShortVideos = [];
let filteredShortVideos = [];

async function loadShortVideos() {
    // Show loading status
    const loadingStatus = document.getElementById('shortsLoadingStatus');
    const contentDiv = document.getElementById('shortsVideosContent');
    
    if (loadingStatus) {
        loadingStatus.classList.remove('hidden');
    }
    if (contentDiv) {
        contentDiv.classList.add('hidden');
    }
    
    // Get job ID from URL if currentJobId is not set
    let jobId = currentJobId;
    if (!jobId) {
        const urlParams = new URLSearchParams(window.location.search);
        jobId = urlParams.get('job');
        if (jobId) {
            currentJobId = jobId;
        }
    }
    
    if (!jobId) {
        if (loadingStatus) {
            loadingStatus.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: var(--warning-yellow);"></i>
                <p class="text-lg" style="color: var(--text-primary);">No analysis job found</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">Please analyze a channel first</p>
            `;
        }
        return;
    }
    
    // Load short videos data
    try {
        const response = await fetch(`${API_BASE}/analysis/${jobId}/short-videos`);
        if (response.ok) {
            const data = await response.json();
            allShortVideos = data.shorts || [];
            filteredShortVideos = [...allShortVideos];
            displayShortVideos(data);
            
            if (loadingStatus) {
                loadingStatus.classList.add('hidden');
            }
            if (contentDiv) {
                contentDiv.classList.remove('hidden');
            }
        } else {
            let errorMessage = 'Failed to load short videos';
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorMessage;
            } catch (e) {
                // Ignore JSON parse errors
            }
            
            console.error('Short videos error:', response.status, errorMessage);
            if (loadingStatus) {
                loadingStatus.innerHTML = `
                    <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                    <p class="text-lg" style="color: var(--text-primary);">Error loading short videos</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">${errorMessage}</p>
                `;
            }
        }
    } catch (error) {
        console.error('Could not load short videos:', error);
        if (loadingStatus) {
            loadingStatus.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                <p class="text-lg" style="color: var(--text-primary);">Error loading short videos</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">${error.message}</p>
            `;
        }
    }
}

function displayShortVideos(data) {
    const summary = data.summary || {};
    const videos = data.shorts || [];
    
    // Display summary stats
    const summaryContainer = document.getElementById('shortsSummaryStats');
    if (summaryContainer) {
        summaryContainer.innerHTML = `
            <div class="text-center p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                <p class="text-xs mb-1" style="color: var(--text-secondary);">Total Shorts</p>
                <p class="text-2xl font-bold" style="color: #ff0000;">${summary.total_videos || 0}</p>
            </div>
            <div class="text-center p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                <p class="text-xs mb-1" style="color: var(--text-secondary);">Avg Views</p>
                <p class="text-2xl font-bold" style="color: var(--youtube-red);">${formatNumber(summary.avg_views || 0)}</p>
            </div>
            <div class="text-center p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                <p class="text-xs mb-1" style="color: var(--text-secondary);">Avg Engagement</p>
                <p class="text-2xl font-bold" style="color: var(--success-green);">${(summary.avg_engagement_rate || 0).toFixed(2)}%</p>
            </div>
            <div class="text-center p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                <p class="text-xs mb-1" style="color: var(--text-secondary);">Avg SEO Score</p>
                <p class="text-2xl font-bold" style="color: var(--warning-yellow);">${(summary.avg_seo_score || 0).toFixed(1)}</p>
            </div>
        `;
    }
    
    // Display videos table
    renderShortVideosTable();
}

function renderShortVideosTable() {
    const tableBody = document.getElementById('shortsVideosTableBody');
    if (!tableBody) return;
    
    if (filteredShortVideos.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="10" class="text-center py-8" style="color: var(--text-muted);">
                    <i class="fas fa-video text-3xl mb-3"></i>
                    <p>No short videos found</p>
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = filteredShortVideos.map(video => {
        const publishedDate = video.published_at ? new Date(video.published_at).toLocaleDateString() : 'N/A';
        const tags = Array.isArray(video.tags) ? video.tags.slice(0, 3).join(', ') : 'No tags';
        const seoScore = video.seo_score || 0;
        const seoColor = seoScore >= 70 ? 'var(--success-green)' : seoScore >= 50 ? 'var(--warning-yellow)' : '#f85149';
        
        return `
            <tr class="hover:bg-opacity-50" style="border-bottom: 1px solid var(--dark-border); transition: background-color 0.2s;" 
                onmouseover="this.style.backgroundColor='var(--dark-surface-hover)'" 
                onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4">
                    <a href="${video.video_url || `https://www.youtube.com/watch?v=${video.id}`}" target="_blank" rel="noopener noreferrer">
                        <img src="${video.thumbnail_url || ''}" alt="${video.title}" 
                             class="w-24 h-16 object-cover rounded" 
                             style="min-width: 96px; min-height: 64px;"
                             onerror="this.src='data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'96\\' height=\\'64\\'%3E%3Crect fill=\\'%23333\\' width=\\'96\\' height=\\'64\\'/%3E%3Ctext fill=\\'%23999\\' x=\\'50%25\\' y=\\'50%25\\' text-anchor=\\'middle\\' dy=\\'.3em\\'%3ENo Image%3C/text%3E%3C/svg%3E'">
                    </a>
                </td>
                <td class="py-3 px-4">
                    <a href="${video.video_url || `https://www.youtube.com/watch?v=${video.id}`}" 
                       target="_blank" rel="noopener noreferrer"
                       class="font-semibold hover:underline" 
                       style="color: var(--youtube-red); max-width: 300px; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
                       title="${video.title}">
                        ${escapeHtml(video.title || 'Untitled')}
                    </a>
                </td>
                <td class="py-3 px-4" style="color: var(--text-primary);">
                    ${video.duration_formatted || `${video.duration_seconds || 0}s`}
                </td>
                <td class="py-3 px-4" style="color: var(--text-primary);">
                    ${formatNumber(video.view_count || 0)}
                </td>
                <td class="py-3 px-4" style="color: var(--text-primary);">
                    ${formatNumber(video.like_count || 0)}
                </td>
                <td class="py-3 px-4">
                    <span class="font-semibold" style="color: var(--success-green);">
                        ${(video.engagement_rate || 0).toFixed(2)}%
                    </span>
                    <div class="text-xs" style="color: var(--text-muted);">
                        ${formatNumber((video.like_count || 0) + (video.comment_count || 0))} total
                    </div>
                </td>
                <td class="py-3 px-4">
                    <div class="flex items-center space-x-2">
                        <span class="font-semibold" style="color: ${seoColor};">
                            ${seoScore.toFixed(1)}
                        </span>
                        ${video.seo_improvements && Object.keys(video.seo_improvements).length > 0 ? `
                            <button onclick="showSEOImprovements('${video.id}')" 
                                    class="text-xs px-2 py-1 rounded" 
                                    style="background-color: var(--dark-surface-hover); color: var(--linkedin-blue);"
                                    title="View SEO improvements">
                                <i class="fas fa-lightbulb"></i>
                            </button>
                        ` : ''}
                    </div>
                </td>
                <td class="py-3 px-4" style="color: var(--text-secondary); max-width: 200px;">
                    <div class="text-sm truncate" title="${tags}">
                        ${tags || 'No tags'}
                    </div>
                    ${video.recommended_tags && video.recommended_tags.length > 0 ? `
                        <div class="text-xs mt-1" style="color: var(--text-muted);">
                            <i class="fas fa-star"></i> ${video.recommended_tags.length} recommended
                        </div>
                    ` : ''}
                </td>
                <td class="py-3 px-4" style="color: var(--text-secondary);">
                    ${publishedDate}
                </td>
                <td class="py-3 px-4">
                    <a href="${video.video_url || `https://www.youtube.com/watch?v=${video.id}`}" 
                       target="_blank" rel="noopener noreferrer"
                       class="px-3 py-1 rounded text-sm font-semibold"
                       style="background-color: var(--youtube-red); color: white; display: inline-block;">
                        <i class="fas fa-external-link-alt mr-1"></i>View
                    </a>
                </td>
            </tr>
        `;
    }).join('');
}

function filterShortsVideos() {
    const searchInput = document.getElementById('shortsSearchInput');
    if (!searchInput) return;
    
    const searchTerm = searchInput.value.toLowerCase().trim();
    
    if (!searchTerm) {
        filteredShortVideos = [...allShortVideos];
    } else {
        filteredShortVideos = allShortVideos.filter(video => {
            const title = (video.title || '').toLowerCase();
            const description = (video.description || '').toLowerCase();
            const tags = Array.isArray(video.tags) ? video.tags.join(' ').toLowerCase() : '';
            return title.includes(searchTerm) || description.includes(searchTerm) || tags.includes(searchTerm);
        });
    }
    
    renderShortVideosTable();
}

function sortShortsVideos() {
    const sortSelect = document.getElementById('shortsSortSelect');
    if (!sortSelect) return;
    
    const sortBy = sortSelect.value;
    
    filteredShortVideos.sort((a, b) => {
        switch (sortBy) {
            case 'views':
                return (b.view_count || 0) - (a.view_count || 0);
            case 'engagement':
                return (b.engagement_rate || 0) - (a.engagement_rate || 0);
            case 'seo':
                return (b.seo_score || 0) - (a.seo_score || 0);
            case 'likes':
                return (b.like_count || 0) - (a.like_count || 0);
            case 'published':
                const dateA = a.published_at ? new Date(a.published_at) : new Date(0);
                const dateB = b.published_at ? new Date(b.published_at) : new Date(0);
                return dateB - dateA;
            default:
                return 0;
        }
    });
    
    renderShortVideosTable();
}

function showSEOImprovements(videoId) {
    const video = allShortVideos.find(v => v.id === videoId);
    if (!video || !video.seo_improvements) return;
    
    const improvements = video.seo_improvements;
    let message = `SEO Improvements for: ${video.title}\n\n`;
    
    if (improvements.title && improvements.title.length > 0) {
        message += 'Title Improvements:\n';
        improvements.title.forEach(imp => {
            message += `• ${imp}\n`;
        });
        message += '\n';
    }
    
    if (improvements.description && improvements.description.length > 0) {
        message += 'Description Improvements:\n';
        improvements.description.forEach(imp => {
            message += `• ${imp}\n`;
        });
        message += '\n';
    }
    
    if (improvements.tags && improvements.tags.length > 0) {
        message += 'Tag Improvements:\n';
        improvements.tags.forEach(imp => {
            message += `• ${imp}\n`;
        });
    }
    
    alert(message);
}

function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
}

function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Growth Advisor Tab Functions
async function loadGrowthAdvisor() {
    // Show loading status
    const loadingStatus = document.getElementById('growthLoadingStatus');
    const contentDiv = document.getElementById('growthAnalysisContent');
    
    if (loadingStatus) {
        loadingStatus.classList.remove('hidden');
    }
    if (contentDiv) {
        contentDiv.classList.add('hidden');
    }
    
    // Get job ID from URL if currentJobId is not set
    let jobId = currentJobId;
    if (!jobId) {
        const urlParams = new URLSearchParams(window.location.search);
        jobId = urlParams.get('job');
        if (jobId) {
            currentJobId = jobId;
        }
    }
    
    if (!jobId) {
        if (loadingStatus) {
            loadingStatus.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: var(--warning-yellow);"></i>
                <p class="text-lg" style="color: var(--text-primary);">No analysis job found</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">Please analyze a channel first</p>
            `;
        }
        return;
    }
    
    // Load growth analysis data
    try {
        const response = await fetch(`${API_BASE}/analysis/${jobId}/growth-advisor`);
        if (response.ok) {
            const data = await response.json();
            displayGrowthAnalysis(data.growth_analysis);
            
            if (loadingStatus) {
                loadingStatus.classList.add('hidden');
            }
            if (contentDiv) {
                contentDiv.classList.remove('hidden');
            }
        } else {
            let errorMessage = 'Failed to load growth analysis';
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorMessage;
            } catch (e) {
                // Ignore JSON parse errors
            }
            
            console.error('Growth analysis error:', response.status, errorMessage);
            if (loadingStatus) {
                loadingStatus.innerHTML = `
                    <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                    <p class="text-lg" style="color: var(--text-primary);">Error loading growth analysis</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">${errorMessage}</p>
                `;
            }
        }
    } catch (error) {
        console.error('Could not load growth analysis:', error);
        if (loadingStatus) {
            loadingStatus.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                <p class="text-lg" style="color: var(--text-primary);">Error loading growth analysis</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">${error.message}</p>
            `;
        }
    }
}

function displayGrowthAnalysis(analysis) {
    if (!analysis) return;
    
    // Display growth score cards
    displayGrowthScoreCards(analysis);
    
    // Display identity analysis
    displayIdentityAnalysis(analysis.identity_analysis);
    
    // Display CTR analysis
    displayCTRAnalysis(analysis.ctr_analysis);
    
    // Display format analysis
    displayFormatAnalysis(analysis.format_analysis);
    
    // Display description analysis
    displayDescriptionAnalysis(analysis.description_analysis);
    
    // Display action plan
    displayActionPlan(analysis.action_plan);
    
    // Display recommendations
    displayRecommendations(analysis.recommendations);
}

function displayGrowthScoreCards(analysis) {
    const container = document.getElementById('growthScoreCards');
    if (!container) return;
    
    const growthScore = analysis.growth_score || 0;
    const identityScore = analysis.identity_analysis?.score || 0;
    const ctrScore = analysis.ctr_analysis?.score || 0;
    const formatScore = analysis.format_analysis?.score || 0;
    
    const getScoreColor = (score) => {
        if (score >= 70) return 'var(--success-green)';
        if (score >= 50) return 'var(--warning-yellow)';
        return '#f85149';
    };
    
    const getScoreLabel = (score) => {
        if (score >= 70) return 'Excellent';
        if (score >= 50) return 'Good';
        if (score >= 30) return 'Needs Work';
        return 'Critical';
    };
    
    container.innerHTML = `
        <div class="text-center p-6 rounded-lg" style="background-color: var(--dark-surface-hover); border: 2px solid ${getScoreColor(growthScore)};">
            <p class="text-sm mb-2" style="color: var(--text-secondary);">Overall Growth Score</p>
            <p class="text-4xl font-bold mb-2" style="color: ${getScoreColor(growthScore)};">${growthScore.toFixed(1)}</p>
            <p class="text-xs" style="color: var(--text-muted);">${getScoreLabel(growthScore)}</p>
        </div>
        <div class="text-center p-6 rounded-lg" style="background-color: var(--dark-surface-hover);">
            <p class="text-sm mb-2" style="color: var(--text-secondary);">Channel Identity</p>
            <p class="text-3xl font-bold mb-2" style="color: ${getScoreColor(identityScore)};">${identityScore.toFixed(1)}</p>
            <p class="text-xs" style="color: var(--text-muted);">Through Line Strength</p>
        </div>
        <div class="text-center p-6 rounded-lg" style="background-color: var(--dark-surface-hover);">
            <p class="text-sm mb-2" style="color: var(--text-secondary);">CTR Potential</p>
            <p class="text-3xl font-bold mb-2" style="color: ${getScoreColor(ctrScore)};">${ctrScore.toFixed(1)}</p>
            <p class="text-xs" style="color: var(--text-muted);">Thumbnails & Titles</p>
        </div>
        <div class="text-center p-6 rounded-lg" style="background-color: var(--dark-surface-hover);">
            <p class="text-sm mb-2" style="color: var(--text-secondary);">Format Consistency</p>
            <p class="text-3xl font-bold mb-2" style="color: ${getScoreColor(formatScore)};">${formatScore.toFixed(1)}</p>
            <p class="text-xs" style="color: var(--text-muted);">Repeatable Formats</p>
        </div>
    `;
}

function displayIdentityAnalysis(identity) {
    if (!identity) return;
    
    const container = document.getElementById('channelIdentityAnalysis');
    const badge = document.getElementById('identityScoreBadge');
    
    if (badge) {
        const score = identity.score || 0;
        const color = score >= 70 ? 'var(--success-green)' : score >= 50 ? 'var(--warning-yellow)' : '#f85149';
        badge.textContent = `${score.toFixed(0)}/100`;
        badge.style.backgroundColor = color + '20';
        badge.style.borderColor = color;
        badge.style.color = color;
    }
    
    if (container) {
        const throughLine = identity.through_line || 'Not identified';
        const strength = identity.through_line_strength || 0;
        const diversity = identity.topic_diversity || 0;
        
        let issuesHTML = '';
        if (identity.issues && identity.issues.length > 0) {
            issuesHTML = `
                <div class="mb-4">
                    <h4 class="font-semibold mb-2" style="color: #f85149;">
                        <i class="fas fa-exclamation-circle mr-2"></i>Issues Found
                    </h4>
                    <ul class="list-disc list-inside space-y-1" style="color: var(--text-secondary);">
                        ${identity.issues.map(issue => `<li>${escapeHtml(issue)}</li>`).join('')}
                    </ul>
                </div>
            `;
        }
        
        let recommendationsHTML = '';
        if (identity.recommendations && identity.recommendations.length > 0) {
            recommendationsHTML = `
                <div>
                    <h4 class="font-semibold mb-2" style="color: var(--success-green);">
                        <i class="fas fa-check-circle mr-2"></i>Recommendations
                    </h4>
                    <ul class="list-disc list-inside space-y-1" style="color: var(--text-secondary);">
                        ${identity.recommendations.map(rec => `<li>${escapeHtml(rec)}</li>`).join('')}
                    </ul>
                </div>
            `;
        }
        
        container.innerHTML = `
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                    <p class="text-xs mb-1" style="color: var(--text-muted);">Through Line</p>
                    <p class="font-semibold" style="color: var(--text-primary);">${escapeHtml(throughLine)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                    <p class="text-xs mb-1" style="color: var(--text-muted);">Through Line Strength</p>
                    <p class="font-semibold" style="color: var(--text-primary);">${strength.toFixed(1)}%</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                    <p class="text-xs mb-1" style="color: var(--text-muted);">Topic Diversity</p>
                    <p class="font-semibold" style="color: var(--text-primary);">${diversity.toFixed(1)}%</p>
                </div>
            </div>
            ${issuesHTML}
            ${recommendationsHTML}
        `;
    }
}

function displayCTRAnalysis(ctr) {
    if (!ctr) return;
    
    const container = document.getElementById('ctrAnalysis');
    const badge = document.getElementById('ctrScoreBadge');
    
    if (badge) {
        const score = ctr.score || 0;
        const color = score >= 70 ? 'var(--success-green)' : score >= 50 ? 'var(--warning-yellow)' : '#f85149';
        badge.textContent = `${score.toFixed(0)}/100`;
        badge.style.backgroundColor = color + '20';
        badge.style.borderColor = color;
        badge.style.color = color;
    }
    
    if (container) {
        const titleAnalysis = ctr.title_analysis || {};
        const thumbnailAnalysis = ctr.thumbnail_analysis || {};
        
        let issuesHTML = '';
        if (ctr.issues && ctr.issues.length > 0) {
            issuesHTML = `
                <div class="mb-4">
                    <h4 class="font-semibold mb-2" style="color: #f85149;">
                        <i class="fas fa-exclamation-circle mr-2"></i>Issues Found
                    </h4>
                    <ul class="list-disc list-inside space-y-1" style="color: var(--text-secondary);">
                        ${ctr.issues.map(issue => `<li>${escapeHtml(issue)}</li>`).join('')}
                    </ul>
                </div>
            `;
        }
        
        let recommendationsHTML = '';
        if (ctr.recommendations && ctr.recommendations.length > 0) {
            recommendationsHTML = `
                <div>
                    <h4 class="font-semibold mb-2" style="color: var(--success-green);">
                        <i class="fas fa-check-circle mr-2"></i>Recommendations
                    </h4>
                    <ul class="list-disc list-inside space-y-1" style="color: var(--text-secondary);">
                        ${ctr.recommendations.map(rec => `<li>${escapeHtml(rec)}</li>`).join('')}
                    </ul>
                </div>
            `;
        }
        
        container.innerHTML = `
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                    <h4 class="font-semibold mb-3" style="color: var(--text-primary);">Title Analysis</h4>
                    <div class="space-y-2 text-sm">
                        <div class="flex justify-between">
                            <span style="color: var(--text-secondary);">Avg Length:</span>
                            <span style="color: var(--text-primary);">${titleAnalysis.avg_length || 0} chars</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-secondary);">Optimal Length Rate:</span>
                            <span style="color: var(--text-primary);">${titleAnalysis.optimal_length_rate || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-secondary);">Hook Usage:</span>
                            <span style="color: var(--text-primary);">${titleAnalysis.hook_usage_rate || 0}%</span>
                        </div>
                    </div>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                    <h4 class="font-semibold mb-3" style="color: var(--text-primary);">Thumbnail Analysis</h4>
                    <div class="space-y-2 text-sm">
                        <div class="flex justify-between">
                            <span style="color: var(--text-secondary);">Faces in Thumbnails:</span>
                            <span style="color: var(--text-primary);">${thumbnailAnalysis.has_faces_rate || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-secondary);">Contrast Score:</span>
                            <span style="color: var(--text-primary);">${thumbnailAnalysis.contrast_score || 0}/10</span>
                        </div>
                    </div>
                </div>
            </div>
            ${issuesHTML}
            ${recommendationsHTML}
        `;
    }
}

function displayFormatAnalysis(formats) {
    if (!formats) return;
    
    const container = document.getElementById('formatAnalysis');
    const badge = document.getElementById('formatScoreBadge');
    
    if (badge) {
        const score = formats.score || 0;
        const color = score >= 70 ? 'var(--success-green)' : score >= 50 ? 'var(--warning-yellow)' : '#f85149';
        badge.textContent = `${score.toFixed(0)}/100`;
        badge.style.backgroundColor = color + '20';
        badge.style.borderColor = color;
        badge.style.color = color;
    }
    
    if (container) {
        const formatsList = formats.formats_identified || [];
        const consistency = formats.format_consistency || 0;
        
        let formatsHTML = '';
        if (formatsList.length > 0) {
            formatsHTML = `
                <div class="mb-4">
                    <h4 class="font-semibold mb-3" style="color: var(--text-primary);">Identified Formats</h4>
                    <div class="grid grid-cols-1 md:grid-cols-2 gap-3">
                        ${formatsList.map(fmt => `
                            <div class="p-3 rounded-lg" style="background-color: var(--dark-surface-hover);">
                                <div class="flex justify-between items-center mb-2">
                                    <span class="font-semibold" style="color: var(--text-primary);">${escapeHtml(fmt.type)}</span>
                                    <span class="text-sm" style="color: var(--text-secondary);">${fmt.percentage}%</span>
                                </div>
                                <div class="text-xs" style="color: var(--text-muted);">
                                    ${fmt.count} videos • ${formatNumber(fmt.avg_views)} avg views
                                </div>
                            </div>
                        `).join('')}
                    </div>
                </div>
            `;
        }
        
        let issuesHTML = '';
        if (formats.issues && formats.issues.length > 0) {
            issuesHTML = `
                <div class="mb-4">
                    <h4 class="font-semibold mb-2" style="color: #f85149;">
                        <i class="fas fa-exclamation-circle mr-2"></i>Issues Found
                    </h4>
                    <ul class="list-disc list-inside space-y-1" style="color: var(--text-secondary);">
                        ${formats.issues.map(issue => `<li>${escapeHtml(issue)}</li>`).join('')}
                    </ul>
                </div>
            `;
        }
        
        let recommendationsHTML = '';
        if (formats.recommendations && formats.recommendations.length > 0) {
            recommendationsHTML = `
                <div>
                    <h4 class="font-semibold mb-2" style="color: var(--success-green);">
                        <i class="fas fa-check-circle mr-2"></i>Recommendations
                    </h4>
                    <ul class="list-disc list-inside space-y-1" style="color: var(--text-secondary);">
                        ${formats.recommendations.map(rec => `<li>${escapeHtml(rec)}</li>`).join('')}
                    </ul>
                </div>
            `;
        }
        
        container.innerHTML = `
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                <p class="text-sm mb-1" style="color: var(--text-muted);">Format Consistency</p>
                <p class="text-2xl font-bold" style="color: var(--youtube-red);">${consistency.toFixed(1)}%</p>
                <p class="text-xs mt-1" style="color: var(--text-muted);">Top 3 formats coverage</p>
            </div>
            ${formatsHTML}
            ${issuesHTML}
            ${recommendationsHTML}
        `;
    }
}

function displayDescriptionAnalysis(descriptions) {
    if (!descriptions) return;
    
    const container = document.getElementById('descriptionAnalysis');
    
    if (container) {
        const avgLength = descriptions.avg_length || 0;
        const optimalRate = descriptions.optimal_length_rate || 0;
        const keywordRate = descriptions.keyword_usage_rate || 0;
        
        let issuesHTML = '';
        if (descriptions.issues && descriptions.issues.length > 0) {
            issuesHTML = `
                <div class="mb-4">
                    <h4 class="font-semibold mb-2" style="color: #f85149;">
                        <i class="fas fa-exclamation-circle mr-2"></i>Issues Found
                    </h4>
                    <ul class="list-disc list-inside space-y-1" style="color: var(--text-secondary);">
                        ${descriptions.issues.map(issue => `<li>${escapeHtml(issue)}</li>`).join('')}
                    </ul>
                </div>
            `;
        }
        
        let recommendationsHTML = '';
        if (descriptions.recommendations && descriptions.recommendations.length > 0) {
            recommendationsHTML = `
                <div>
                    <h4 class="font-semibold mb-2" style="color: var(--success-green);">
                        <i class="fas fa-check-circle mr-2"></i>Recommendations
                    </h4>
                    <ul class="list-disc list-inside space-y-1" style="color: var(--text-secondary);">
                        ${descriptions.recommendations.map(rec => `<li>${escapeHtml(rec)}</li>`).join('')}
                    </ul>
                </div>
            `;
        }
        
        container.innerHTML = `
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                    <p class="text-xs mb-1" style="color: var(--text-muted);">Avg Description Length</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${avgLength.toFixed(0)}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">characters</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                    <p class="text-xs mb-1" style="color: var(--text-muted);">Optimal Length Rate</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${optimalRate.toFixed(1)}%</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">200+ characters</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                    <p class="text-xs mb-1" style="color: var(--text-muted);">Keyword Usage</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${keywordRate.toFixed(1)}%</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">titles in descriptions</p>
                </div>
            </div>
            ${issuesHTML}
            ${recommendationsHTML}
        `;
    }
}

function displayActionPlan(plan) {
    const container = document.getElementById('actionPlan');
    if (!container || !plan || plan.length === 0) return;
    
    container.innerHTML = plan.map(step => {
        const priorityColor = step.priority === 'high' ? '#f85149' : step.priority === 'medium' ? 'var(--warning-yellow)' : 'var(--success-green)';
        return `
            <div class="p-4 rounded-lg mb-3" style="background-color: var(--dark-surface-hover); border-left: 4px solid ${priorityColor};">
                <div class="flex items-start">
                    <div class="flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center mr-3" style="background-color: ${priorityColor}20; color: ${priorityColor};">
                        <span class="font-bold">${step.step}</span>
                    </div>
                    <div class="flex-1">
                        <h4 class="font-semibold mb-1" style="color: var(--text-primary);">${escapeHtml(step.title)}</h4>
                        <p class="text-sm" style="color: var(--text-secondary);">${escapeHtml(step.description)}</p>
                        <span class="inline-block mt-2 px-2 py-1 text-xs rounded" style="background-color: ${priorityColor}20; color: ${priorityColor};">
                            ${step.priority.toUpperCase()} PRIORITY
                        </span>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

function displayRecommendations(recommendations) {
    const container = document.getElementById('growthRecommendations');
    if (!container || !recommendations || recommendations.length === 0) return;
    
    container.innerHTML = recommendations.map(rec => {
        const priorityColor = rec.priority === 'high' ? '#f85149' : rec.priority === 'medium' ? 'var(--warning-yellow)' : 'var(--success-green)';
        return `
            <div class="p-4 rounded-lg mb-3" style="background-color: var(--dark-surface-hover); border-left: 4px solid ${priorityColor};">
                <div class="flex items-start justify-between">
                    <div class="flex-1">
                        <div class="flex items-center mb-2">
                            <span class="text-xs px-2 py-1 rounded mr-2" style="background-color: var(--dark-surface); color: var(--text-muted);">
                                ${escapeHtml(rec.category || 'Recommendation')}
                            </span>
                            <span class="text-xs px-2 py-1 rounded" style="background-color: ${priorityColor}20; color: ${priorityColor};">
                                ${rec.priority ? rec.priority.toUpperCase() : 'MEDIUM'} PRIORITY
                            </span>
                        </div>
                        <h4 class="font-semibold mb-1" style="color: var(--text-primary);">${escapeHtml(rec.title || 'Recommendation')}</h4>
                        <p class="text-sm" style="color: var(--text-secondary);">${escapeHtml(rec.description || '')}</p>
                    </div>
                </div>
            </div>
        `;
    }).join('');
}

// Upload Schedule Tab Functions
let allScheduleVideos = [];
let filteredScheduleVideos = [];

async function loadUploadSchedule() {
    // Show loading status
    const loadingStatus = document.getElementById('scheduleLoadingStatus');
    const contentDiv = document.getElementById('scheduleAnalysisContent');
    
    if (loadingStatus) {
        loadingStatus.classList.remove('hidden');
    }
    if (contentDiv) {
        contentDiv.classList.add('hidden');
    }
    
    // Get job ID from URL if currentJobId is not set
    let jobId = currentJobId;
    if (!jobId) {
        const urlParams = new URLSearchParams(window.location.search);
        jobId = urlParams.get('job');
        if (jobId) {
            currentJobId = jobId;
        }
    }
    
    if (!jobId) {
        if (loadingStatus) {
            loadingStatus.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: var(--warning-yellow);"></i>
                <p class="text-lg" style="color: var(--text-primary);">No analysis job found</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">Please analyze a channel first</p>
            `;
        }
        return;
    }
    
    // Load upload schedule data
    try {
        const response = await fetch(`${API_BASE}/analysis/${jobId}/upload-schedule`);
        if (response.ok) {
            const data = await response.json();
            allScheduleVideos = data.videos || [];
            filteredScheduleVideos = [...allScheduleVideos];
            displayUploadSchedule(data);
            
            if (loadingStatus) {
                loadingStatus.classList.add('hidden');
            }
            if (contentDiv) {
                contentDiv.classList.remove('hidden');
            }
        } else {
            let errorMessage = 'Failed to load upload schedule';
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorMessage;
            } catch (e) {
                // Ignore JSON parse errors
            }
            
            console.error('Upload schedule error:', response.status, errorMessage);
            if (loadingStatus) {
                loadingStatus.innerHTML = `
                    <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                    <p class="text-lg" style="color: var(--text-primary);">Error loading upload schedule</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">${errorMessage}</p>
                `;
            }
        }
    } catch (error) {
        console.error('Could not load upload schedule:', error);
        if (loadingStatus) {
            loadingStatus.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                <p class="text-lg" style="color: var(--text-primary);">Error loading upload schedule</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">${error.message}</p>
            `;
        }
    }
}

function displayUploadSchedule(data) {
    const summary = data.timing_summary || {};
    const videos = data.videos || [];
    
    // Display timing summary
    displayTimingSummary(summary);
    
    // Display videos table
    renderScheduleVideosTable();
}

function displayTimingSummary(summary) {
    // Display best upload days
    const bestDaysContainer = document.getElementById('bestUploadDays');
    if (bestDaysContainer) {
        const mostActiveDays = summary.most_active_days || [];
        if (mostActiveDays.length > 0) {
            bestDaysContainer.innerHTML = mostActiveDays.map(day => `
                <div class="flex items-center justify-between p-2 rounded" style="background-color: var(--dark-surface);">
                    <span class="font-semibold" style="color: var(--text-primary);">${escapeHtml(day.day)}</span>
                    <span class="text-sm" style="color: var(--youtube-red);">${day.count} videos</span>
                </div>
            `).join('');
        } else {
            bestDaysContainer.innerHTML = '<p class="text-sm" style="color: var(--text-muted);">No data available</p>';
        }
    }
    
    // Display best upload hours
    const bestHoursContainer = document.getElementById('bestUploadHours');
    if (bestHoursContainer) {
        const mostActiveHours = summary.most_active_hours || [];
        if (mostActiveHours.length > 0) {
            bestHoursContainer.innerHTML = mostActiveHours.slice(0, 10).map(hour => `
                <div class="flex items-center justify-between p-2 rounded" style="background-color: var(--dark-surface);">
                    <span class="font-semibold" style="color: var(--text-primary);">${hour.time}</span>
                    <span class="text-sm" style="color: var(--success-green);">${hour.count} videos</span>
                </div>
            `).join('');
        } else {
            bestHoursContainer.innerHTML = '<p class="text-sm" style="color: var(--text-muted);">No data available</p>';
        }
    }
    
    // Display day/hour breakdown
    const breakdownContainer = document.getElementById('dayHourBreakdown');
    if (breakdownContainer) {
        const dayHourMatrix = summary.day_hour_breakdown || {};
        const daysOrder = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
        
        // Find max count for color scaling
        let maxCount = 0;
        for (const day in dayHourMatrix) {
            for (const hour in dayHourMatrix[day]) {
                maxCount = Math.max(maxCount, dayHourMatrix[day][hour]);
            }
        }
        
        let tableHTML = '<table class="w-full text-sm" style="border-collapse: collapse;">';
        tableHTML += '<thead><tr><th class="p-2 text-left" style="color: var(--text-primary); border-bottom: 1px solid var(--dark-border);">Day</th>';
        for (let h = 0; h < 24; h += 2) {
            tableHTML += `<th class="p-2 text-center" style="color: var(--text-secondary); border-bottom: 1px solid var(--dark-border);">${h.toString().padStart(2, '0')}:00</th>`;
        }
        tableHTML += '</tr></thead><tbody>';
        
        for (const day of daysOrder) {
            if (dayHourMatrix[day]) {
                tableHTML += `<tr><td class="p-2 font-semibold" style="color: var(--text-primary); border-right: 1px solid var(--dark-border);">${day}</td>`;
                for (let h = 0; h < 24; h += 2) {
                    const hour = `${h.toString().padStart(2, '0')}:00`;
                    const count = dayHourMatrix[day][hour] || 0;
                    const intensity = maxCount > 0 ? (count / maxCount) : 0;
                    const bgColor = intensity > 0.7 ? 'rgba(255, 0, 0, 0.8)' : 
                                   intensity > 0.4 ? 'rgba(255, 0, 0, 0.5)' : 
                                   intensity > 0 ? 'rgba(255, 0, 0, 0.2)' : 'transparent';
                    tableHTML += `<td class="p-2 text-center" style="background-color: ${bgColor}; color: ${intensity > 0.5 ? 'white' : 'var(--text-primary)'};">${count || ''}</td>`;
                }
                tableHTML += '</tr>';
            }
        }
        tableHTML += '</tbody></table>';
        
        breakdownContainer.innerHTML = tableHTML;
    }
}

function renderScheduleVideosTable() {
    const tableBody = document.getElementById('scheduleVideosTableBody');
    if (!tableBody) return;
    
    if (filteredScheduleVideos.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="8" class="text-center py-8" style="color: var(--text-muted);">
                    <i class="fas fa-video text-3xl mb-3"></i>
                    <p>No videos found</p>
                </td>
            </tr>
        `;
        return;
    }
    
    tableBody.innerHTML = filteredScheduleVideos.map(video => {
        const typeColor = video.is_short ? '#ff0000' : 'var(--linkedin-blue)';
        const typeBgColor = video.is_short ? 'rgba(255, 0, 0, 0.2)' : 'rgba(255, 0, 0, 0.2)';
        
        return `
            <tr class="hover:bg-opacity-50" style="border-bottom: 1px solid var(--dark-border); transition: background-color 0.2s;" 
                onmouseover="this.style.backgroundColor='var(--dark-surface-hover)'" 
                onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4">
                    <a href="${video.video_url || `https://www.youtube.com/watch?v=${video.id}`}" target="_blank" rel="noopener noreferrer">
                        <img src="${video.thumbnail_url || ''}" alt="${video.title}" 
                             class="w-24 h-16 object-cover rounded" 
                             style="min-width: 96px; min-height: 64px;"
                             onerror="this.src='data:image/svg+xml,%3Csvg xmlns=\\'http://www.w3.org/2000/svg\\' width=\\'96\\' height=\\'64\\'%3E%3Crect fill=\\'%23333\\' width=\\'96\\' height=\\'64\\'/%3E%3Ctext fill=\\'%23999\\' x=\\'50%25\\' y=\\'50%25\\' text-anchor=\\'middle\\' dy=\\'.3em\\'%3ENo Image%3C/text%3E%3C/svg%3E'">
                    </a>
                </td>
                <td class="py-3 px-4">
                    <a href="${video.video_url || `https://www.youtube.com/watch?v=${video.id}`}" 
                       target="_blank" rel="noopener noreferrer"
                       class="font-semibold hover:underline" 
                       style="color: var(--youtube-red); max-width: 300px; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
                       title="${video.title}">
                        ${escapeHtml(video.title || 'Untitled')}
                    </a>
                </td>
                <td class="py-3 px-4">
                    <span class="px-2 py-1 rounded text-xs font-semibold" 
                          style="background-color: ${typeBgColor}; color: ${typeColor}; border: 1px solid ${typeColor};">
                        ${video.video_type || (video.is_short ? 'Short' : 'Long')}
                    </span>
                </td>
                <td class="py-3 px-4" style="color: var(--text-primary);">
                    ${video.upload_date || 'Unknown'}
                </td>
                <td class="py-3 px-4" style="color: var(--text-primary);">
                    ${video.upload_time || 'Unknown'}
                </td>
                <td class="py-3 px-4" style="color: var(--text-secondary);">
                    ${video.day_of_week || 'Unknown'}
                </td>
                <td class="py-3 px-4" style="color: var(--text-primary);">
                    ${formatNumber(video.view_count || 0)}
                </td>
                <td class="py-3 px-4">
                    <a href="${video.video_url || `https://www.youtube.com/watch?v=${video.id}`}" 
                       target="_blank" rel="noopener noreferrer"
                       class="px-3 py-1 rounded text-sm font-semibold"
                       style="background-color: var(--youtube-red); color: white; display: inline-block;">
                        <i class="fas fa-external-link-alt mr-1"></i>View
                    </a>
                </td>
            </tr>
        `;
    }).join('');
}

function filterScheduleVideos() {
    const searchInput = document.getElementById('scheduleSearchInput');
    const filterSelect = document.getElementById('scheduleFilterSelect');
    
    if (!searchInput || !filterSelect) return;
    
    const searchTerm = searchInput.value.toLowerCase().trim();
    const filterType = filterSelect.value;
    
    filteredScheduleVideos = allScheduleVideos.filter(video => {
        // Search filter
        if (searchTerm) {
            const title = (video.title || '').toLowerCase();
            if (!title.includes(searchTerm)) {
                return false;
            }
        }
        
        // Type filter
        if (filterType === 'short' && !video.is_short) {
            return false;
        }
        if (filterType === 'long' && video.is_short) {
            return false;
        }
        
        return true;
    });
    
    renderScheduleVideosTable();
}

function sortScheduleVideos() {
    const sortSelect = document.getElementById('scheduleSortSelect');
    if (!sortSelect) return;
    
    const sortBy = sortSelect.value;
    
    filteredScheduleVideos.sort((a, b) => {
        switch (sortBy) {
            case 'date-desc':
                const dateA = a.published_at_pkt ? new Date(a.published_at_pkt) : new Date(0);
                const dateB = b.published_at_pkt ? new Date(b.published_at_pkt) : new Date(0);
                return dateB - dateA;
            case 'date-asc':
                const dateA2 = a.published_at_pkt ? new Date(a.published_at_pkt) : new Date(0);
                const dateB2 = b.published_at_pkt ? new Date(b.published_at_pkt) : new Date(0);
                return dateA2 - dateB2;
            case 'views-desc':
                return (b.view_count || 0) - (a.view_count || 0);
            case 'views-asc':
                return (a.view_count || 0) - (b.view_count || 0);
            default:
                return 0;
        }
    });
    
    renderScheduleVideosTable();
}

function displayUploadRecommendations(recommendations) {
    const container = document.getElementById('uploadRecommendations');
    if (!container) return;
    
    if (!recommendations || (!recommendations.best_days && !recommendations.best_times)) {
        container.innerHTML = '<p class="text-sm" style="color: var(--text-muted);">Not enough data to generate recommendations</p>';
        return;
    }
    
    const bestDays = recommendations.best_days || [];
    const bestTimes = recommendations.best_times || [];
    const bestDaysShorts = recommendations.best_days_for_shorts || [];
    const bestTimesShorts = recommendations.best_times_for_shorts || [];
    const bestDaysLong = recommendations.best_days_for_long || [];
    const bestTimesLong = recommendations.best_times_for_long || [];
    const insights = recommendations.insights || [];
    
    let html = '';
    
    // Overall recommendations
    if (bestDays.length > 0 || bestTimes.length > 0) {
        html += `
                    <div class="p-4 rounded-lg mb-4" style="background-color: var(--dark-surface-hover); border-left: 4px solid var(--youtube-red);">
                <h4 class="font-semibold mb-3 flex items-center" style="color: var(--text-primary);">
                    <i class="fas fa-star mr-2" style="color: var(--youtube-red);"></i>
                    Overall Best Upload Times
                </h4>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    ${bestDays.length > 0 ? `
                        <div>
                            <p class="text-sm mb-2 font-semibold" style="color: var(--text-secondary);">Best Days:</p>
                            <div class="space-y-2">
                                ${bestDays.map((day, idx) => `
                                    <div class="flex items-center justify-between p-2 rounded" style="background-color: var(--dark-surface);">
                                        <div class="flex items-center">
                                            <span class="w-6 h-6 rounded-full flex items-center justify-center mr-2 text-xs font-bold" 
                                                  style="background-color: var(--youtube-red); color: white;">${idx + 1}</span>
                                            <span class="font-semibold" style="color: var(--text-primary);">${day.day}</span>
                                        </div>
                                        <span class="text-sm" style="color: var(--success-green);">${formatNumber(day.avg_views)} avg views</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                    ${bestTimes.length > 0 ? `
                        <div>
                            <p class="text-sm mb-2 font-semibold" style="color: var(--text-secondary);">Best Times:</p>
                            <div class="space-y-2">
                                ${bestTimes.map((time, idx) => `
                                    <div class="flex items-center justify-between p-2 rounded" style="background-color: var(--dark-surface);">
                                        <div class="flex items-center">
                                            <span class="w-6 h-6 rounded-full flex items-center justify-center mr-2 text-xs font-bold" 
                                                  style="background-color: var(--youtube-red); color: white;">${idx + 1}</span>
                                            <span class="font-semibold" style="color: var(--text-primary);">${time.time} PKT</span>
                                        </div>
                                        <span class="text-sm" style="color: var(--success-green);">${formatNumber(time.avg_views)} avg views</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }
    
    // Shorts-specific recommendations
    if (bestDaysShorts.length > 0 || bestTimesShorts.length > 0) {
        html += `
            <div class="p-4 rounded-lg mb-4" style="background-color: var(--dark-surface-hover); border-left: 4px solid #ff0000;">
                <h4 class="font-semibold mb-3 flex items-center" style="color: var(--text-primary);">
                    <i class="fas fa-video mr-2" style="color: #ff0000;"></i>
                    Best Times for Short Videos
                </h4>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    ${bestDaysShorts.length > 0 ? `
                        <div>
                            <p class="text-sm mb-2 font-semibold" style="color: var(--text-secondary);">Best Days for Shorts:</p>
                            <div class="space-y-2">
                                ${bestDaysShorts.map((day, idx) => `
                                    <div class="flex items-center justify-between p-2 rounded" style="background-color: var(--dark-surface);">
                                        <div class="flex items-center">
                                            <span class="w-6 h-6 rounded-full flex items-center justify-center mr-2 text-xs font-bold" 
                                                  style="background-color: #ff0000; color: white;">${idx + 1}</span>
                                            <span class="font-semibold" style="color: var(--text-primary);">${day.day}</span>
                                        </div>
                                        <span class="text-sm" style="color: var(--success-green);">${formatNumber(day.avg_views)} avg views</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                    ${bestTimesShorts.length > 0 ? `
                        <div>
                            <p class="text-sm mb-2 font-semibold" style="color: var(--text-secondary);">Best Times for Shorts:</p>
                            <div class="space-y-2">
                                ${bestTimesShorts.map((time, idx) => `
                                    <div class="flex items-center justify-between p-2 rounded" style="background-color: var(--dark-surface);">
                                        <div class="flex items-center">
                                            <span class="w-6 h-6 rounded-full flex items-center justify-center mr-2 text-xs font-bold" 
                                                  style="background-color: #ff0000; color: white;">${idx + 1}</span>
                                            <span class="font-semibold" style="color: var(--text-primary);">${time.time} PKT</span>
                                        </div>
                                        <span class="text-sm" style="color: var(--success-green);">${formatNumber(time.avg_views)} avg views</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }
    
    // Long-form specific recommendations
    if (bestDaysLong.length > 0 || bestTimesLong.length > 0) {
        html += `
                    <div class="p-4 rounded-lg mb-4" style="background-color: var(--dark-surface-hover); border-left: 4px solid var(--youtube-red);">
                <h4 class="font-semibold mb-3 flex items-center" style="color: var(--text-primary);">
                    <i class="fas fa-film mr-2" style="color: var(--youtube-red);"></i>
                    Best Times for Long-Form Videos
                </h4>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    ${bestDaysLong.length > 0 ? `
                        <div>
                            <p class="text-sm mb-2 font-semibold" style="color: var(--text-secondary);">Best Days for Long Videos:</p>
                            <div class="space-y-2">
                                ${bestDaysLong.map((day, idx) => `
                                    <div class="flex items-center justify-between p-2 rounded" style="background-color: var(--dark-surface);">
                                        <div class="flex items-center">
                                            <span class="w-6 h-6 rounded-full flex items-center justify-center mr-2 text-xs font-bold" 
                                                  style="background-color: var(--youtube-red); color: white;">${idx + 1}</span>
                                            <span class="font-semibold" style="color: var(--text-primary);">${day.day}</span>
                                        </div>
                                        <span class="text-sm" style="color: var(--success-green);">${formatNumber(day.avg_views)} avg views</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                    ${bestTimesLong.length > 0 ? `
                        <div>
                            <p class="text-sm mb-2 font-semibold" style="color: var(--text-secondary);">Best Times for Long Videos:</p>
                            <div class="space-y-2">
                                ${bestTimesLong.map((time, idx) => `
                                    <div class="flex items-center justify-between p-2 rounded" style="background-color: var(--dark-surface);">
                                        <div class="flex items-center">
                                            <span class="w-6 h-6 rounded-full flex items-center justify-center mr-2 text-xs font-bold" 
                                                  style="background-color: var(--youtube-red); color: white;">${idx + 1}</span>
                                            <span class="font-semibold" style="color: var(--text-primary);">${time.time} PKT</span>
                                        </div>
                                        <span class="text-sm" style="color: var(--success-green);">${formatNumber(time.avg_views)} avg views</span>
                                    </div>
                                `).join('')}
                            </div>
                        </div>
                    ` : ''}
                </div>
            </div>
        `;
    }
    
    // Insights
    if (insights.length > 0) {
        html += `
            <div class="p-4 rounded-lg" style="background-color: var(--dark-surface-hover); border-left: 4px solid var(--warning-yellow);">
                <h4 class="font-semibold mb-3 flex items-center" style="color: var(--text-primary);">
                    <i class="fas fa-chart-line mr-2" style="color: var(--warning-yellow);"></i>
                    Key Insights
                </h4>
                <ul class="space-y-2">
                    ${insights.map(insight => `
                        <li class="flex items-start">
                            <i class="fas fa-check-circle mr-2 mt-1" style="color: var(--success-green);"></i>
                            <span style="color: var(--text-secondary);">${escapeHtml(insight)}</span>
                        </li>
                    `).join('')}
                </ul>
            </div>
        `;
    }
    
    // Action recommendation
    if (bestDays.length > 0 && bestTimes.length > 0) {
        const topDay = bestDays[0];
        const topTime = bestTimes[0];
        html += `
            <div class="p-4 rounded-lg mt-4" style="background: linear-gradient(135deg, rgba(255, 0, 0, 0.15) 0%, rgba(255, 0, 0, 0.05) 100%); border: 2px solid var(--youtube-red);">
                <h4 class="font-semibold mb-2 flex items-center" style="color: var(--text-primary);">
                    <i class="fas fa-calendar-check mr-2" style="color: var(--youtube-red);"></i>
                    Recommended Upload Schedule for Next Months
                </h4>
                <p class="text-sm mb-3" style="color: var(--text-secondary);">
                    For maximum views, schedule your uploads on <strong style="color: var(--text-primary);">${topDay.day}s at ${topTime.time} PKT</strong>.
                    This combination has shown the best average performance for your channel.
                </p>
                <div class="flex flex-wrap gap-2">
                    ${bestDays.slice(0, 3).map(day => `
                        <span class="px-3 py-1 rounded text-sm font-semibold" 
                              style="background-color: var(--youtube-red); color: white;">
                            ${day.day}
                        </span>
                    `).join('')}
                    <span class="px-3 py-1 rounded text-sm font-semibold" 
                          style="background-color: var(--success-green); color: white;">
                        at ${topTime.time} PKT
                    </span>
                </div>
            </div>
        `;
    }
    
    container.innerHTML = html;
}

// Best Upload Times Tab Functions
async function loadBestUploadTimes() {
    // Show loading status
    const loadingStatus = document.getElementById('bestTimesLoadingStatus');
    const contentDiv = document.getElementById('bestTimesContent');
    
    if (loadingStatus) {
        loadingStatus.classList.remove('hidden');
    }
    if (contentDiv) {
        contentDiv.classList.add('hidden');
    }
    
    // Get job ID from URL if currentJobId is not set
    let jobId = currentJobId;
    if (!jobId) {
        const urlParams = new URLSearchParams(window.location.search);
        jobId = urlParams.get('job');
        if (jobId) {
            currentJobId = jobId;
        }
    }
    
    if (!jobId) {
        if (loadingStatus) {
            loadingStatus.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: var(--warning-yellow);"></i>
                <p class="text-lg" style="color: var(--text-primary);">No analysis job found</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">Please analyze a channel first</p>
            `;
        }
        return;
    }
    
    // Load upload schedule data to get recommendations
    try {
        const response = await fetch(`${API_BASE}/analysis/${jobId}/upload-schedule`);
        if (response.ok) {
            const data = await response.json();
            const recommendations = data.recommendations || {};
            
            // Display recommendations
            displayUploadRecommendations(recommendations);
            
            if (loadingStatus) {
                loadingStatus.classList.add('hidden');
            }
            if (contentDiv) {
                contentDiv.classList.remove('hidden');
            }
        } else {
            let errorMessage = 'Failed to load best upload times';
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorMessage;
            } catch (e) {
                // Ignore JSON parse errors
            }
            
            console.error('Best upload times error:', response.status, errorMessage);
            if (loadingStatus) {
                loadingStatus.innerHTML = `
                    <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                    <p class="text-lg" style="color: var(--text-primary);">Error loading best upload times</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">${errorMessage}</p>
                `;
            }
        }
    } catch (error) {
        console.error('Could not load best upload times:', error);
        if (loadingStatus) {
            loadingStatus.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                <p class="text-lg" style="color: var(--text-primary);">Error loading best upload times</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">${error.message}</p>
            `;
        }
    }
}

// Load Revenue Intelligence data
async function loadRevenueIntelligence() {
    // Show loading
    const loadingDiv = document.getElementById('revenueLoading');
    const contentDiv = document.getElementById('revenueContent');
    
    if (loadingDiv) {
        loadingDiv.classList.remove('hidden');
    }
    if (contentDiv) {
        contentDiv.classList.add('hidden');
    }
    
    // Get job ID
    let jobId = currentJobId;
    if (!jobId) {
        const urlParams = new URLSearchParams(window.location.search);
        jobId = urlParams.get('job');
        if (jobId) {
            currentJobId = jobId;
        }
    }
    
    if (!jobId) {
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: var(--warning-yellow);"></i>
                <p class="text-lg" style="color: var(--text-primary);">No analysis job found</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">Please analyze a channel first</p>
            `;
        }
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/analysis/${jobId}/revenue`);
        if (response.ok) {
            const data = await response.json();
            displayRevenueIntelligence(data);
            
            if (loadingDiv) {
                loadingDiv.classList.add('hidden');
            }
            if (contentDiv) {
                contentDiv.classList.remove('hidden');
            }
        } else {
            let errorMessage = 'Failed to load revenue intelligence';
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorMessage;
            } catch (e) {
                // Ignore JSON parse errors
            }
            
            console.error('Revenue intelligence error:', response.status, errorMessage);
            if (loadingDiv) {
                loadingDiv.innerHTML = `
                    <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                    <p class="text-lg" style="color: var(--text-primary);">Error loading revenue intelligence</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">${errorMessage}</p>
                `;
            }
        }
    } catch (error) {
        console.error('Could not load revenue intelligence:', error);
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                <p class="text-lg" style="color: var(--text-primary);">Error loading revenue intelligence</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">${error.message}</p>
            `;
        }
    }
}

// Display Revenue Intelligence
function displayRevenueIntelligence(data) {
    const contentDiv = document.getElementById('revenueContent');
    if (!contentDiv) return;
    
    const revenue = data.revenue_estimates || {};
    const monetized = data.monetized_views || {};
    const rpm = data.adjusted_rpm || {};
    const rpmAnalysis = data.rpm_analysis || {};
    const metrics = data.revenue_metrics || {};
    const sensitivity = data.sensitivity_analysis || {};
    const formatSplit = rpmAnalysis.format_split || {};
    const videoBreakdown = data.video_revenue_breakdown || [];
    
    let html = `
        <!-- Revenue Estimates Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-dollar-sign mr-2" style="color: var(--youtube-red);"></i>
                Revenue Estimates
            </h2>
            
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Lifetime Revenue</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(revenue.lifetime?.estimated || 0)}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${formatNumber(monetized.monetized_views || 0)} monetized views</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Monthly Revenue</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(revenue.monthly?.estimated || 0)}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">Est. per month</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Weekly Revenue</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(revenue.weekly?.estimated || 0)}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">Est. per week</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Daily Revenue</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(revenue.daily?.estimated || 0)}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">Est. per day</p>
                </div>
            </div>
            
            <!-- Revenue Range -->
            <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Revenue Range Projection</p>
                <div class="flex items-center justify-between">
                    <div class="text-center flex-1">
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Low Estimate</p>
                        <p class="text-lg font-bold" style="color: #f85149;">$${formatNumber(revenue.range?.low || 0)}</p>
                    </div>
                    <div class="text-center flex-1 border-l border-r" style="border-color: var(--dark-border);">
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Mid Estimate</p>
                        <p class="text-lg font-bold" style="color: var(--youtube-red);">$${formatNumber(revenue.range?.mid || 0)}</p>
                    </div>
                    <div class="text-center flex-1">
                        <p class="text-xs mb-1" style="color: var(--text-muted);">High Estimate</p>
                        <p class="text-lg font-bold" style="color: #3fb950;">$${formatNumber(revenue.range?.high || 0)}</p>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Monetized Views & RPM Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-chart-bar mr-2" style="color: var(--youtube-red);"></i>
                Monetized Views & RPM Analysis
            </h2>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Total Views</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${formatNumber(monetized.total_views || 0)}</p>
                    <p class="text-xs mt-2" style="color: var(--text-muted);">Monetized: ${formatNumber(monetized.monetized_views || 0)} (${monetized.monetization_rate || 0}%)</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">Non-monetized: ${formatNumber(monetized.non_monetized_views || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Adjusted RPM</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${rpm.final_rpm?.toFixed(2) || '0.00'}</p>
                    <p class="text-xs mt-2" style="color: var(--text-muted);">Base RPM: $${rpm.base?.toFixed(2) || '0.00'}</p>
                </div>
            </div>
            
            <!-- RPM Breakdown -->
            <div class="p-4 rounded-lg mb-4" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">RPM Multipliers</p>
                <div class="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Country</p>
                        <p class="font-semibold" style="color: var(--text-primary);">${rpm.country_multiplier?.toFixed(2) || '1.00'}x</p>
                    </div>
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Niche</p>
                        <p class="font-semibold" style="color: var(--text-primary);">${rpm.niche_multiplier?.toFixed(2) || '1.00'}x</p>
                    </div>
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Length Boost</p>
                        <p class="font-semibold" style="color: var(--text-primary);">${rpm.length_boost?.toFixed(2) || '1.00'}x</p>
                    </div>
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Engagement</p>
                        <p class="font-semibold" style="color: var(--text-primary);">${rpm.engagement_adjustment?.toFixed(2) || '1.00'}x</p>
                    </div>
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Seasonal</p>
                        <p class="font-semibold" style="color: var(--text-primary);">${rpm.seasonal_adjustment?.toFixed(2) || '1.00'}x</p>
                    </div>
                </div>
            </div>
            
            <!-- Format Split -->
            <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Format-Based Revenue Split</p>
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Long-Form Videos</p>
                        <p class="text-lg font-bold" style="color: var(--text-primary);">$${formatNumber(formatSplit.long_form?.revenue_share || 0)}</p>
                        <p class="text-xs mt-1" style="color: var(--text-muted);">${formatNumber(formatSplit.long_form?.views || 0)} views (${formatSplit.long_form?.percentage?.toFixed(1) || 0}%)</p>
                    </div>
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Shorts</p>
                        <p class="text-lg font-bold" style="color: var(--text-primary);">$${formatNumber(formatSplit.shorts?.revenue_share || 0)}</p>
                        <p class="text-xs mt-1" style="color: var(--text-muted);">${formatNumber(formatSplit.shorts?.views || 0)} views (${formatSplit.shorts?.percentage?.toFixed(1) || 0}%)</p>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Revenue Metrics Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-chart-line mr-2" style="color: var(--youtube-red);"></i>
                Revenue Metrics & Analytics
            </h2>
            
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Confidence Score</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${metrics.confidence_score?.score || 0}/100</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${metrics.confidence_score?.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Volatility Index</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${metrics.volatility_index?.index || 0}/100</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${metrics.volatility_index?.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Growth Rate</p>
                    <p class="text-2xl font-bold" style="color: ${(metrics.growth_rate?.rate || 0) > 0 ? '#3fb950' : '#f85149'};">
                        ${(metrics.growth_rate?.rate || 0) > 0 ? '+' : ''}${metrics.growth_rate?.rate?.toFixed(1) || 0}%
                    </p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${metrics.growth_rate?.trend || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Stability Score</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${metrics.stability_score?.score || 0}/100</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${metrics.stability_score?.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Acceleration</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${metrics.acceleration_indicator?.indicator?.toFixed(1) || 0}%</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${metrics.acceleration_indicator?.status || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Trend Forecast</p>
                    <p class="text-lg font-bold" style="color: var(--text-primary);">${metrics.trend_forecast?.forecast || 'N/A'}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">Confidence: ${metrics.trend_forecast?.confidence || 'N/A'}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">Next month: ${(metrics.trend_forecast?.next_month_change || 0) > 0 ? '+' : ''}${metrics.trend_forecast?.next_month_change?.toFixed(1) || 0}%</p>
                </div>
            </div>
        </div>
        
        <!-- Sensitivity Analysis Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-sliders-h mr-2" style="color: var(--youtube-red);"></i>
                Revenue Sensitivity Simulator
            </h2>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">RPM Impact</p>
                    <div class="space-y-2 text-sm">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">+20% RPM:</span>
                            <span class="font-semibold" style="color: #3fb950;">+$${formatNumber(sensitivity.rpm_impact?.['+20%'] || 0)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">+10% RPM:</span>
                            <span class="font-semibold" style="color: #3fb950;">+$${formatNumber(sensitivity.rpm_impact?.['+10%'] || 0)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">-10% RPM:</span>
                            <span class="font-semibold" style="color: #f85149;">$${formatNumber(sensitivity.rpm_impact?.['-10%'] || 0)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">-20% RPM:</span>
                            <span class="font-semibold" style="color: #f85149;">$${formatNumber(sensitivity.rpm_impact?.['-20%'] || 0)}</span>
                        </div>
                    </div>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Views Impact</p>
                    <div class="space-y-2 text-sm">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">+20% Views:</span>
                            <span class="font-semibold" style="color: #3fb950;">+$${formatNumber(sensitivity.views_impact?.['+20%'] || 0)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">+10% Views:</span>
                            <span class="font-semibold" style="color: #3fb950;">+$${formatNumber(sensitivity.views_impact?.['+10%'] || 0)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">-10% Views:</span>
                            <span class="font-semibold" style="color: #f85149;">$${formatNumber(sensitivity.views_impact?.['-10%'] || 0)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">-20% Views:</span>
                            <span class="font-semibold" style="color: #f85149;">$${formatNumber(sensitivity.views_impact?.['-20%'] || 0)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    // Add video revenue breakdown if available
    if (videoBreakdown.length > 0) {
        html += `
            <div class="linkedin-card p-6 mb-6 fade-in">
                <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                    <i class="fas fa-list mr-2" style="color: var(--youtube-red);"></i>
                    Top Videos Revenue Breakdown
                </h2>
                <div class="overflow-x-auto">
                    <table class="w-full" style="color: var(--text-primary);">
                        <thead>
                            <tr style="border-bottom: 1px solid var(--dark-border);">
                                <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Video</th>
                                <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Views</th>
                                <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Monetized</th>
                                <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Est. Revenue</th>
                                <th class="text-center py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Type</th>
                            </tr>
                        </thead>
                        <tbody>
        `;
        
        videoBreakdown.slice(0, 20).forEach((video, index) => {
            html += `
                <tr style="border-bottom: 1px solid var(--dark-border);" class="hover:bg-opacity-10" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                    <td class="py-3 px-4 text-sm">${index + 1}. ${escapeHtml(video.title)}</td>
                    <td class="py-3 px-4 text-sm text-right">${formatNumber(video.views)}</td>
                    <td class="py-3 px-4 text-sm text-right">${formatNumber(video.monetized_views)}</td>
                    <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">$${formatNumber(video.estimated_revenue)}</td>
                    <td class="py-3 px-4 text-sm text-center">
                        <span class="px-2 py-1 rounded text-xs" style="background-color: ${video.is_short ? '#f85149' : 'var(--linkedin-blue)'}; color: white;">
                            ${video.is_short ? 'Short' : 'Long'}
                        </span>
                    </td>
                </tr>
            `;
        });
        
        html += `
                        </tbody>
                    </table>
                </div>
            </div>
        `;
    }
    
    contentDiv.innerHTML = html;
}

// Helper function to format numbers
function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(2) + 'M';
    } else if (num >= 1000) {
        return (num / 1000).toFixed(2) + 'K';
    }
    return num.toFixed(2);
}

// Helper function to escape HTML
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Load Performance Analytics data
async function loadPerformanceAnalytics() {
    // Show loading
    const loadingDiv = document.getElementById('performanceLoading');
    const contentDiv = document.getElementById('performanceContent');
    
    if (loadingDiv) {
        loadingDiv.classList.remove('hidden');
    }
    if (contentDiv) {
        contentDiv.classList.add('hidden');
    }
    
    // Get job ID
    let jobId = currentJobId;
    if (!jobId) {
        const urlParams = new URLSearchParams(window.location.search);
        jobId = urlParams.get('job');
        if (jobId) {
            currentJobId = jobId;
        }
    }
    
    if (!jobId) {
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: var(--warning-yellow);"></i>
                <p class="text-lg" style="color: var(--text-primary);">No analysis job found</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">Please analyze a channel first</p>
            `;
        }
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/analysis/${jobId}/performance`);
        if (response.ok) {
            const data = await response.json();
            displayPerformanceAnalytics(data);
            
            if (loadingDiv) {
                loadingDiv.classList.add('hidden');
            }
            if (contentDiv) {
                contentDiv.classList.remove('hidden');
            }
        } else {
            let errorMessage = 'Failed to load performance analytics';
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorMessage;
            } catch (e) {
                // Ignore JSON parse errors
            }
            
            console.error('Performance analytics error:', response.status, errorMessage);
            if (loadingDiv) {
                loadingDiv.innerHTML = `
                    <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                    <p class="text-lg" style="color: var(--text-primary);">Error loading performance analytics</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">${errorMessage}</p>
                `;
            }
        }
    } catch (error) {
        console.error('Could not load performance analytics:', error);
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                <p class="text-lg" style="color: var(--text-primary);">Error loading performance analytics</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">${error.message}</p>
            `;
        }
    }
}

// Display Performance Analytics
function displayPerformanceAnalytics(data) {
    const contentDiv = document.getElementById('performanceContent');
    if (!contentDiv) return;
    
    const viewsTracker = data.total_views_tracker || {};
    const growthTrend = data.growth_trend || {};
    const subscriberGrowth = data.subscriber_growth_rate || {};
    const uploadFreq = data.upload_frequency || {};
    const viewsPerSub = data.views_per_subscriber || {};
    const activityScore = data.activity_score || {};
    const consistency = data.consistency_index || {};
    const momentum = data.momentum_score || {};
    const maturity = data.maturity_stage || {};
    const breakout = data.breakout_probability || {};
    const summary = data.summary || {};
    
    let html = `
        <!-- Total Views Tracker Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-eye mr-2" style="color: var(--youtube-red);"></i>
                Total Channel Views Tracker
            </h2>
            
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Total Views</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${formatNumber(viewsTracker.total_views || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Last 30 Days</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${formatNumber(viewsTracker.views_last_30_days || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Last 90 Days</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${formatNumber(viewsTracker.views_last_90_days || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Last Year</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${formatNumber(viewsTracker.views_last_year || 0)}</p>
                </div>
            </div>
            
            <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-sm mb-1" style="color: var(--text-secondary);">30-Day Growth Rate</p>
                        <p class="text-xl font-bold" style="color: ${(viewsTracker.growth_rate_30d || 0) > 0 ? '#3fb950' : '#f85149'};">
                            ${(viewsTracker.growth_rate_30d || 0) > 0 ? '+' : ''}${viewsTracker.growth_rate_30d?.toFixed(1) || 0}%
                        </p>
                    </div>
                    <div>
                        <p class="text-sm mb-1" style="color: var(--text-secondary);">Trend</p>
                        <p class="text-lg font-semibold" style="color: var(--text-primary);">${viewsTracker.trend || 'N/A'}</p>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Growth Trend Monitor Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-chart-line mr-2" style="color: var(--youtube-red);"></i>
                Channel Growth Trend Monitor
            </h2>
            
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Growth Trend</p>
                    <p class="text-2xl font-bold" style="color: ${growthTrend.direction === 'Up' ? '#3fb950' : growthTrend.direction === 'Down' ? '#f85149' : 'var(--text-primary)'};">
                        ${growthTrend.trend || 'N/A'}
                    </p>
                    <p class="text-xs mt-2" style="color: var(--text-muted);">Direction: ${growthTrend.direction || 'Unknown'}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">Strength: ${growthTrend.strength || 0}/100</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Growth Percentage</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">
                        ${(growthTrend.growth_percentage || 0) > 0 ? '+' : ''}${growthTrend.growth_percentage?.toFixed(2) || 0}%
                    </p>
                    <p class="text-xs mt-2" style="color: var(--text-muted);">Recent Avg: ${formatNumber(growthTrend.recent_avg_views || 0)}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">Older Avg: ${formatNumber(growthTrend.older_avg_views || 0)}</p>
                </div>
            </div>
        </div>
        
        <!-- Subscriber Growth Rate Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-users mr-2" style="color: var(--youtube-red);"></i>
                Subscriber Growth Rate Tracker
            </h2>
            
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Current Subscribers</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${formatNumber(subscriberGrowth.current_subscribers || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Est. Monthly Growth</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${formatNumber(subscriberGrowth.estimated_monthly_growth || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Growth Rate</p>
                    <p class="text-2xl font-bold" style="color: ${(subscriberGrowth.growth_rate_percentage || 0) > 0 ? '#3fb950' : '#f85149'};">
                        ${(subscriberGrowth.growth_rate_percentage || 0) > 0 ? '+' : ''}${subscriberGrowth.growth_rate_percentage?.toFixed(2) || 0}%
                    </p>
                    <p class="text-xs mt-2" style="color: var(--text-muted);">Trend: ${subscriberGrowth.trend || 'N/A'}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">Conversion: ${subscriberGrowth.conversion_rate?.toFixed(3) || 0}%</p>
                </div>
            </div>
        </div>
        
        <!-- Upload Frequency Analyzer Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-calendar-check mr-2" style="color: var(--youtube-red);"></i>
                Upload Frequency Analyzer
            </h2>
            
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Frequency Level</p>
                    <p class="text-xl font-bold" style="color: var(--youtube-red);">${uploadFreq.frequency || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Videos/Week</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${uploadFreq.videos_per_week?.toFixed(2) || 0}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Videos/Month</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${uploadFreq.videos_per_month?.toFixed(2) || 0}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Recent (30d)</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${uploadFreq.recent_uploads_30d || 0}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${uploadFreq.trend || 'N/A'}</p>
                </div>
            </div>
            <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm" style="color: var(--text-muted);">
                    Total Videos: ${uploadFreq.total_videos || 0} | 
                    Channel Age: ${uploadFreq.channel_age_days || 0} days
                </p>
            </div>
        </div>
        
        <!-- Views Per Subscriber Ratio Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-percentage mr-2" style="color: var(--youtube-red);"></i>
                Views Per Subscriber Ratio
            </h2>
            
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Ratio</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${viewsPerSub.ratio?.toFixed(2) || 0}</p>
                    <p class="text-xs mt-2" style="color: var(--text-muted);">views per subscriber</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Status</p>
                    <p class="text-xl font-bold" style="color: ${viewsPerSub.status === 'Excellent' ? '#3fb950' : viewsPerSub.status === 'Good' ? 'var(--youtube-red)' : viewsPerSub.status === 'Average' ? 'var(--warning-yellow)' : '#f85149'};">
                        ${viewsPerSub.status || 'N/A'}
                    </p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Total Views</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${formatNumber(viewsPerSub.total_views || 0)}</p>
                    <p class="text-xs mt-2" style="color: var(--text-muted);">Subscribers: ${formatNumber(viewsPerSub.subscriber_count || 0)}</p>
                </div>
            </div>
        </div>
        
        <!-- Performance Metrics Grid -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
            <!-- Channel Activity Score -->
            <div class="linkedin-card p-6 fade-in">
                <h2 class="text-xl font-bold mb-4" style="color: var(--text-primary);">
                    <i class="fas fa-bolt mr-2" style="color: var(--youtube-red);"></i>
                    Channel Activity Score
                </h2>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Score</p>
                    <p class="text-4xl font-bold mb-2" style="color: var(--youtube-red);">${activityScore.score || 0}/100</p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${activityScore.level || 'N/A'}</p>
                </div>
            </div>
            
            <!-- Performance Consistency Index -->
            <div class="linkedin-card p-6 fade-in">
                <h2 class="text-xl font-bold mb-4" style="color: var(--text-primary);">
                    <i class="fas fa-chart-area mr-2" style="color: var(--youtube-red);"></i>
                    Performance Consistency Index
                </h2>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Score</p>
                    <p class="text-4xl font-bold mb-2" style="color: var(--youtube-red);">${consistency.score || 0}/100</p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${consistency.level || 'N/A'}</p>
                    <p class="text-xs mt-2" style="color: var(--text-muted);">CV: ${consistency.coefficient_of_variation?.toFixed(2) || 'N/A'}</p>
                </div>
            </div>
            
            <!-- Momentum Score -->
            <div class="linkedin-card p-6 fade-in">
                <h2 class="text-xl font-bold mb-4" style="color: var(--text-primary);">
                    <i class="fas fa-rocket mr-2" style="color: var(--youtube-red);"></i>
                    Momentum Score
                </h2>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Score</p>
                    <p class="text-4xl font-bold mb-2" style="color: var(--youtube-red);">${momentum.score || 0}/100</p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${momentum.level || 'N/A'}</p>
                </div>
            </div>
            
            <!-- Breakout Probability Score -->
            <div class="linkedin-card p-6 fade-in">
                <h2 class="text-xl font-bold mb-4" style="color: var(--text-primary);">
                    <i class="fas fa-star mr-2" style="color: var(--youtube-red);"></i>
                    Breakout Probability Score
                </h2>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Probability</p>
                    <p class="text-4xl font-bold mb-2" style="color: var(--youtube-red);">${breakout.probability || 0}/100</p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${breakout.level || 'N/A'}</p>
                </div>
            </div>
        </div>
        
        <!-- Channel Maturity Stage Detector -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-seedling mr-2" style="color: var(--youtube-red);"></i>
                Channel Maturity Stage Detector
            </h2>
            
            <div class="p-6 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <div class="flex items-center justify-between mb-4">
                    <div>
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Current Stage</p>
                        <p class="text-3xl font-bold" style="color: var(--youtube-red);">${maturity.stage || 'Unknown'}</p>
                    </div>
                    <div class="text-right">
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Channel Age</p>
                        <p class="text-xl font-bold" style="color: var(--text-primary);">${maturity.channel_age_days || 0} days</p>
                    </div>
                </div>
                <p class="text-base mb-4" style="color: var(--text-primary);">${maturity.description || 'N/A'}</p>
                <div class="grid grid-cols-3 gap-4 mt-4">
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Total Videos</p>
                        <p class="text-lg font-semibold" style="color: var(--text-primary);">${maturity.total_videos || 0}</p>
                    </div>
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Subscribers</p>
                        <p class="text-lg font-semibold" style="color: var(--text-primary);">${formatNumber(maturity.subscriber_count || 0)}</p>
                    </div>
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Age (Days)</p>
                        <p class="text-lg font-semibold" style="color: var(--text-primary);">${maturity.channel_age_days || 0}</p>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Breakout Probability Details -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-info-circle mr-2" style="color: var(--youtube-red);"></i>
                Breakout Probability Factors
            </h2>
            
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Upload Consistency</p>
                    <p class="text-lg font-bold" style="color: var(--text-primary);">${breakout.factors?.upload_consistency || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Momentum</p>
                    <p class="text-lg font-bold" style="color: var(--text-primary);">${breakout.factors?.momentum || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Engagement</p>
                    <p class="text-lg font-bold" style="color: var(--text-primary);">${breakout.factors?.engagement || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Growth</p>
                    <p class="text-lg font-bold" style="color: var(--text-primary);">${breakout.factors?.growth || 'N/A'}</p>
                </div>
            </div>
        </div>
    `;
    
    contentDiv.innerHTML = html;
}

// Load Video-Level Intelligence data
async function loadVideoIntelligence() {
    // Show loading
    const loadingDiv = document.getElementById('videoIntelligenceLoading');
    const contentDiv = document.getElementById('videoIntelligenceContent');
    
    if (loadingDiv) {
        loadingDiv.classList.remove('hidden');
    }
    if (contentDiv) {
        contentDiv.classList.add('hidden');
    }
    
    // Get job ID
    let jobId = currentJobId;
    if (!jobId) {
        const urlParams = new URLSearchParams(window.location.search);
        jobId = urlParams.get('job');
        if (jobId) {
            currentJobId = jobId;
        }
    }
    
    if (!jobId) {
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: var(--warning-yellow);"></i>
                <p class="text-lg" style="color: var(--text-primary);">No analysis job found</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">Please analyze a channel first</p>
            `;
        }
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/analysis/${jobId}/video-intelligence`);
        if (response.ok) {
            const data = await response.json();
            displayVideoIntelligence(data);
            
            if (loadingDiv) {
                loadingDiv.classList.add('hidden');
            }
            if (contentDiv) {
                contentDiv.classList.remove('hidden');
            }
        } else {
            let errorMessage = 'Failed to load video intelligence';
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorMessage;
            } catch (e) {
                // Ignore JSON parse errors
            }
            
            console.error('Video intelligence error:', response.status, errorMessage);
            if (loadingDiv) {
                loadingDiv.innerHTML = `
                    <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                    <p class="text-lg" style="color: var(--text-primary);">Error loading video intelligence</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">${errorMessage}</p>
                `;
            }
        }
    } catch (error) {
        console.error('Could not load video intelligence:', error);
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                <p class="text-lg" style="color: var(--text-primary);">Error loading video intelligence</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">${error.message}</p>
            `;
        }
    }
}

// Display Video-Level Intelligence
function displayVideoIntelligence(data) {
    const contentDiv = document.getElementById('videoIntelligenceContent');
    if (!contentDiv) return;
    
    const revenuePerVideo = data.revenue_per_video || {};
    const performanceRanking = data.performance_ranking || {};
    const evergreenScores = data.evergreen_scores || {};
    const viralSpike = data.viral_spike_impact || {};
    const ageVsRevenue = data.age_vs_revenue_curve || {};
    const revenueDecay = data.revenue_decay || {};
    const revenuePerMinute = data.revenue_per_minute || {};
    const efficiency = data.upload_to_revenue_efficiency || {};
    const lifecycle = data.lifecycle_value_predictor || {};
    const performanceByLength = data.performance_by_length || {};
    
    let html = `
        <!-- Summary Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-info-circle mr-2" style="color: var(--youtube-red);"></i>
                Video Intelligence Summary
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Total Videos</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${data.total_videos || 0}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Total Est. Revenue</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(revenuePerVideo.total_revenue || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Avg Revenue/Video</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(revenuePerVideo.average_revenue_per_video || 0)}</p>
                </div>
            </div>
        </div>
        
        <!-- Revenue Per Video Estimation -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-dollar-sign mr-2" style="color: var(--youtube-red);"></i>
                1. Revenue Per Video Estimation
            </h2>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Video</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Views</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Monetized</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Est. Revenue</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">RPM</th>
                            <th class="text-center py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Type</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (revenuePerVideo.videos || []).slice(0, 20).forEach((video, index) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm">${index + 1}. ${escapeHtml(video.title)}</td>
                <td class="py-3 px-4 text-sm text-right">${formatNumber(video.views)}</td>
                <td class="py-3 px-4 text-sm text-right">${formatNumber(video.monetized_views)}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">$${formatNumber(video.estimated_revenue)}</td>
                <td class="py-3 px-4 text-sm text-right">$${video.rpm?.toFixed(2) || '0.00'}</td>
                <td class="py-3 px-4 text-sm text-center">
                    <span class="px-2 py-1 rounded text-xs" style="background-color: ${video.is_short ? '#f85149' : 'var(--linkedin-blue)'}; color: white;">
                        ${video.is_short ? 'Short' : 'Long'}
                    </span>
                </td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Video Performance Ranking -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-trophy mr-2" style="color: var(--youtube-red);"></i>
                2. Video Performance Ranking
            </h2>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Rank</th>
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Video</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Views</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Engagement</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Score</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (performanceRanking.top_performers || []).slice(0, 20).forEach((video) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm font-bold">#${video.rank}</td>
                <td class="py-3 px-4 text-sm">${escapeHtml(video.title)}</td>
                <td class="py-3 px-4 text-sm text-right">${formatNumber(video.views)}</td>
                <td class="py-3 px-4 text-sm text-right">${video.engagement_rate?.toFixed(2) || 0}%</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">${video.performance_score?.toFixed(1) || 0}</td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Evergreen Revenue Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-infinity mr-2" style="color: var(--youtube-red);"></i>
                3. Evergreen Revenue Score
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2" style="color: var(--text-secondary);">Average Evergreen Score</p>
                <p class="text-2xl font-bold" style="color: var(--youtube-red);">${evergreenScores.average_score?.toFixed(1) || 0}/100</p>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Video</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Age (Days)</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Views/Day</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Score</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Est. Monthly</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (evergreenScores.evergreen_videos || []).slice(0, 15).forEach((video) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm">${escapeHtml(video.title)}</td>
                <td class="py-3 px-4 text-sm text-right">${video.age_days || 0}</td>
                <td class="py-3 px-4 text-sm text-right">${video.recent_views_per_day?.toFixed(1) || 0}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">${video.evergreen_score?.toFixed(1) || 0}</td>
                <td class="py-3 px-4 text-sm text-right">$${formatNumber(video.estimated_monthly_revenue || 0)}</td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Viral Spike Revenue Impact -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-fire mr-2" style="color: var(--youtube-red);"></i>
                4. Viral Spike Revenue Impact
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Viral Videos Count</p>
                        <p class="text-2xl font-bold" style="color: var(--youtube-red);">${viralSpike.viral_count || 0}</p>
                    </div>
                    <div>
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Total Spike Revenue</p>
                        <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(viralSpike.total_spike_revenue || 0)}</p>
                    </div>
                </div>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Video</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Views/Day</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Spike Revenue</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Total Revenue</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Viral Score</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (viralSpike.viral_videos || []).slice(0, 15).forEach((video) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm">${escapeHtml(video.title)}</td>
                <td class="py-3 px-4 text-sm text-right">${formatNumber(video.views_per_day || 0)}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: #f85149;">$${formatNumber(video.spike_revenue || 0)}</td>
                <td class="py-3 px-4 text-sm text-right">$${formatNumber(video.total_revenue || 0)}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">${video.viral_score || 0}</td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Video Age vs Revenue Curve -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-chart-area mr-2" style="color: var(--youtube-red);"></i>
                5. Video Age vs Revenue Curve
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-6 gap-4">
    `;
    
    const ageBuckets = ageVsRevenue.age_buckets || {};
    for (const [bucket, data] of Object.entries(ageBuckets)) {
        html += `
            <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-xs mb-2" style="color: var(--text-secondary);">${bucket}</p>
                <p class="text-lg font-bold" style="color: var(--youtube-red);">$${formatNumber(data.avg_revenue || 0)}</p>
                <p class="text-xs mt-1" style="color: var(--text-muted);">${data.video_count || 0} videos</p>
            </div>
        `;
    }
    
    html += `
            </div>
            ${(ageVsRevenue.insights || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Insights:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${ageVsRevenue.insights.map(insight => `<li class="text-sm" style="color: var(--text-primary);">${insight}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Revenue Decay Analysis -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-chart-line mr-2" style="color: var(--youtube-red);"></i>
                6. Revenue Decay Analysis
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2" style="color: var(--text-secondary);">Average Decay Rate</p>
                <p class="text-2xl font-bold" style="color: var(--youtube-red);">${revenueDecay.average_decay_rate?.toFixed(1) || 0}%</p>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Video</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Age (Days)</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Views/Day</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Decay Rate</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Category</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (revenueDecay.decay_analysis || []).slice(0, 15).forEach((video) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm">${escapeHtml(video.title)}</td>
                <td class="py-3 px-4 text-sm text-right">${video.age_days || 0}</td>
                <td class="py-3 px-4 text-sm text-right">${video.views_per_day?.toFixed(1) || 0}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: ${video.decay_rate < 30 ? '#f85149' : video.decay_rate < 60 ? 'var(--warning-yellow)' : '#3fb950'};">
                    ${video.decay_rate?.toFixed(1) || 0}%
                </td>
                <td class="py-3 px-4 text-sm text-right">${video.decay_category || 'N/A'}</td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Revenue Per Minute of Content -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-clock mr-2" style="color: var(--youtube-red);"></i>
                7. Revenue Per Minute of Content
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2" style="color: var(--text-secondary);">Overall Average</p>
                <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${revenuePerMinute.overall_average?.toFixed(2) || 0}/min</p>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-5 gap-4 mb-4">
    `;
    
    const categoryAverages = revenuePerMinute.category_averages || {};
    for (const [category, avg] of Object.entries(categoryAverages)) {
        html += `
            <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-xs mb-2" style="color: var(--text-secondary);">${category}</p>
                <p class="text-lg font-bold" style="color: var(--youtube-red);">$${avg.toFixed(2)}/min</p>
            </div>
        `;
    }
    
    html += `
            </div>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Video</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Duration</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Views</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Revenue</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">$/Min</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (revenuePerMinute.top_videos || []).slice(0, 15).forEach((video) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm">${escapeHtml(video.title)}</td>
                <td class="py-3 px-4 text-sm text-right">${video.duration_minutes?.toFixed(1) || 0} min</td>
                <td class="py-3 px-4 text-sm text-right">${formatNumber(video.views || 0)}</td>
                <td class="py-3 px-4 text-sm text-right">$${formatNumber(video.revenue || 0)}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">$${video.revenue_per_minute?.toFixed(2) || 0}</td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Upload-to-Revenue Efficiency Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-tachometer-alt mr-2" style="color: var(--youtube-red);"></i>
                8. Upload-to-Revenue Efficiency Score
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2" style="color: var(--text-secondary);">Average Efficiency</p>
                <p class="text-2xl font-bold" style="color: var(--youtube-red);">${efficiency.average_efficiency?.toFixed(1) || 0}/100</p>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Video</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Age (Days)</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Revenue/Day</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Efficiency</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Level</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (efficiency.efficiency_scores || []).slice(0, 15).forEach((video) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm">${escapeHtml(video.title)}</td>
                <td class="py-3 px-4 text-sm text-right">${video.age_days || 0}</td>
                <td class="py-3 px-4 text-sm text-right">$${video.revenue_per_day?.toFixed(2) || 0}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">${video.efficiency_score?.toFixed(1) || 0}</td>
                <td class="py-3 px-4 text-sm text-right">
                    <span class="px-2 py-1 rounded text-xs" style="background-color: ${video.efficiency_level === 'High' ? '#3fb950' : video.efficiency_level === 'Medium' ? 'var(--warning-yellow)' : '#f85149'}; color: white;">
                        ${video.efficiency_level || 'N/A'}
                    </span>
                </td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Content Lifecycle Value Predictor -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-crystal-ball mr-2" style="color: var(--youtube-red);"></i>
                9. Content Lifecycle Value Predictor
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2" style="color: var(--text-secondary);">Total Predicted Lifecycle Value</p>
                <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(lifecycle.total_predicted_value || 0)}</p>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Video</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Current</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">90d Predicted</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">1y Predicted</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Total Value</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (lifecycle.predictions || []).slice(0, 15).forEach((video) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm">${escapeHtml(video.title)}</td>
                <td class="py-3 px-4 text-sm text-right">$${formatNumber(video.current_revenue || 0)}</td>
                <td class="py-3 px-4 text-sm text-right">$${formatNumber(video.predicted_90d_revenue || 0)}</td>
                <td class="py-3 px-4 text-sm text-right">$${formatNumber(video.predicted_1y_revenue || 0)}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">$${formatNumber(video.total_lifecycle_value || 0)}</td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Performance Per Video Length Analysis -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-ruler mr-2" style="color: var(--youtube-red);"></i>
                10. Performance Per Video Length Analysis
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2" style="color: var(--text-secondary);">Best Performing Length</p>
                <p class="text-2xl font-bold" style="color: var(--youtube-red);">${performanceByLength.best_performing_length || 'N/A'}</p>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-5 gap-4">
    `;
    
    const lengthCategories = performanceByLength.length_categories || {};
    for (const [category, data] of Object.entries(lengthCategories)) {
        html += `
            <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">${category}</p>
                <p class="text-lg font-bold mb-2" style="color: var(--youtube-red);">$${formatNumber(data.avg_revenue || 0)}</p>
                <p class="text-xs mb-1" style="color: var(--text-muted);">Avg Views: ${formatNumber(data.avg_views || 0)}</p>
                <p class="text-xs" style="color: var(--text-muted);">Videos: ${data.video_count || 0}</p>
            </div>
        `;
    }
    
    html += `
            </div>
        </div>
    `;
    
    contentDiv.innerHTML = html;
}

// Load Niche Intelligence data
async function loadNicheIntelligence() {
    // Show loading
    const loadingDiv = document.getElementById('nicheIntelligenceLoading');
    const contentDiv = document.getElementById('nicheIntelligenceContent');
    
    if (loadingDiv) {
        loadingDiv.classList.remove('hidden');
    }
    if (contentDiv) {
        contentDiv.classList.add('hidden');
    }
    
    // Get job ID
    let jobId = currentJobId;
    if (!jobId) {
        const urlParams = new URLSearchParams(window.location.search);
        jobId = urlParams.get('job');
        if (jobId) {
            currentJobId = jobId;
        }
    }
    
    if (!jobId) {
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: var(--warning-yellow);"></i>
                <p class="text-lg" style="color: var(--text-primary);">No analysis job found</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">Please analyze a channel first</p>
            `;
        }
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/analysis/${jobId}/niche-intelligence`);
        if (response.ok) {
            const data = await response.json();
            displayNicheIntelligence(data);
            
            if (loadingDiv) {
                loadingDiv.classList.add('hidden');
            }
            if (contentDiv) {
                contentDiv.classList.remove('hidden');
            }
        } else {
            let errorMessage = 'Failed to load niche intelligence';
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorMessage;
            } catch (e) {
                // Ignore JSON parse errors
            }
            
            console.error('Niche intelligence error:', response.status, errorMessage);
            if (loadingDiv) {
                loadingDiv.innerHTML = `
                    <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                    <p class="text-lg" style="color: var(--text-primary);">Error loading niche intelligence</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">${errorMessage}</p>
                `;
            }
        }
    } catch (error) {
        console.error('Could not load niche intelligence:', error);
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                <p class="text-lg" style="color: var(--text-primary);">Error loading niche intelligence</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">${error.message}</p>
            `;
        }
    }
}

// Display Niche Intelligence
function displayNicheIntelligence(data) {
    const contentDiv = document.getElementById('nicheIntelligenceContent');
    if (!contentDiv) return;
    
    const nicheDetection = data.niche_detection || {};
    const topicRevenue = data.topic_revenue_mapping || {};
    const keywordRevenue = data.keyword_revenue_predictor || {};
    const clusterRevenue = data.cluster_revenue_analysis || {};
    const titlePatterns = data.title_pattern_analysis || {};
    const thumbnailImpact = data.thumbnail_impact_score || {};
    const consistency = data.content_consistency_score || {};
    const trendAdoption = data.trend_adoption_index || {};
    const saturationRisk = data.saturation_risk_score || {};
    const replicableFormula = data.replicable_formula || {};
    
    let html = `
        <!-- Summary Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-info-circle mr-2" style="color: var(--youtube-red);"></i>
                Niche Intelligence Summary
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Primary Niche</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${nicheDetection.primary_niche?.charAt(0).toUpperCase() + nicheDetection.primary_niche?.slice(1) || 'Unknown'}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">Confidence: ${nicheDetection.confidence?.toFixed(1) || 0}%</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Content Consistency</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${consistency.score?.toFixed(1) || 0}/100</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${consistency.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Saturation Risk</p>
                    <p class="text-2xl font-bold" style="color: ${saturationRisk.risk === 'High' ? '#f85149' : saturationRisk.risk === 'Medium' ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${saturationRisk.score?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${saturationRisk.risk || 'N/A'}</p>
                </div>
            </div>
        </div>
        
        <!-- AI Niche Detection Engine -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-brain mr-2" style="color: var(--youtube-red);"></i>
                1. AI Niche Detection Engine
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Primary Niche</p>
                        <p class="text-3xl font-bold" style="color: var(--youtube-red);">
                            ${nicheDetection.primary_niche?.charAt(0).toUpperCase() + nicheDetection.primary_niche?.slice(1) || 'Unknown'}
                        </p>
                    </div>
                    <div class="text-right">
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Confidence</p>
                        <p class="text-2xl font-bold" style="color: var(--youtube-red);">${nicheDetection.confidence?.toFixed(1) || 0}%</p>
                    </div>
                </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
    `;
    
    const nicheScores = nicheDetection.niche_scores || {};
    for (const [niche, score] of Object.entries(nicheScores).slice(0, 6)) {
        html += `
            <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2" style="color: var(--text-secondary);">${niche.charAt(0).toUpperCase() + niche.slice(1)}</p>
                <p class="text-xl font-bold" style="color: var(--youtube-red);">${score.toFixed(1)}%</p>
                <p class="text-xs mt-1" style="color: var(--text-muted);">${nicheDetection.niche_video_counts?.[niche] || 0} videos</p>
            </div>
        `;
    }
    
    html += `
            </div>
        </div>
        
        <!-- Topic-to-Revenue Mapping -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-map-marked-alt mr-2" style="color: var(--youtube-red);"></i>
                2. Topic-to-Revenue Mapping
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2" style="color: var(--text-secondary);">Best Performing Topic</p>
                <p class="text-2xl font-bold" style="color: var(--youtube-red);">${topicRevenue.best_performing_topic || 'N/A'}</p>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Topic</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Videos</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Total Revenue</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Avg Revenue/Video</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Avg Views</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    const topicMap = topicRevenue.topic_revenue_map || {};
    for (const [topic, data] of Object.entries(topicMap)) {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm font-semibold">${topic}</td>
                <td class="py-3 px-4 text-sm text-right">${data.video_count || 0}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">$${formatNumber(data.total_revenue || 0)}</td>
                <td class="py-3 px-4 text-sm text-right">$${formatNumber(data.avg_revenue_per_video || 0)}</td>
                <td class="py-3 px-4 text-sm text-right">${formatNumber(data.avg_views_per_video || 0)}</td>
            </tr>
        `;
    }
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Keyword Revenue Predictor -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-key mr-2" style="color: var(--youtube-red);"></i>
                3. Keyword Revenue Predictor
            </h2>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Keyword</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Videos</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Avg Revenue</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Predicted Revenue</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Potential</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (keywordRevenue.top_keywords || []).slice(0, 20).forEach((keyword) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm font-semibold">${escapeHtml(keyword.keyword)}</td>
                <td class="py-3 px-4 text-sm text-right">${keyword.video_count || 0}</td>
                <td class="py-3 px-4 text-sm text-right">$${formatNumber(keyword.avg_revenue || 0)}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">$${formatNumber(keyword.predicted_revenue || 0)}</td>
                <td class="py-3 px-4 text-sm text-right">
                    <span class="px-2 py-1 rounded text-xs" style="background-color: ${keyword.revenue_potential === 'High' ? '#3fb950' : keyword.revenue_potential === 'Medium' ? 'var(--warning-yellow)' : '#f85149'}; color: white;">
                        ${keyword.revenue_potential || 'N/A'}
                    </span>
                </td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Content Cluster Revenue Analysis -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-project-diagram mr-2" style="color: var(--youtube-red);"></i>
                4. Content Cluster Revenue Analysis
            </h2>
            ${clusterRevenue.best_cluster ? `
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2" style="color: var(--text-secondary);">Best Performing Cluster</p>
                <p class="text-lg font-bold" style="color: var(--youtube-red);">${clusterRevenue.best_cluster.cluster_name || 'N/A'}</p>
                <p class="text-xs mt-1" style="color: var(--text-muted);">$${formatNumber(clusterRevenue.best_cluster.total_revenue || 0)} total revenue</p>
            </div>
            ` : ''}
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Cluster</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Videos</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Total Revenue</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Avg Revenue</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Avg Views</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (clusterRevenue.clusters || []).slice(0, 15).forEach((cluster) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm">${escapeHtml(cluster.cluster_name)}</td>
                <td class="py-3 px-4 text-sm text-right">${cluster.video_count || 0}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">$${formatNumber(cluster.total_revenue || 0)}</td>
                <td class="py-3 px-4 text-sm text-right">$${formatNumber(cluster.avg_revenue_per_video || 0)}</td>
                <td class="py-3 px-4 text-sm text-right">${formatNumber(cluster.avg_views_per_video || 0)}</td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Title Pattern Performance Analyzer -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-heading mr-2" style="color: var(--youtube-red);"></i>
                5. Title Pattern Performance Analyzer
            </h2>
            ${titlePatterns.best_pattern ? `
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2" style="color: var(--text-secondary);">Best Performing Pattern</p>
                <p class="text-2xl font-bold" style="color: var(--youtube-red);">${titlePatterns.best_pattern.pattern || 'N/A'}</p>
                <p class="text-xs mt-1" style="color: var(--text-muted);">Performance Score: ${titlePatterns.best_pattern.performance_score?.toFixed(1) || 0}</p>
            </div>
            ` : ''}
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Pattern</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Videos</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Total Revenue</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Avg Revenue</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Score</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (titlePatterns.patterns || []).forEach((pattern) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm font-semibold">${pattern.pattern}</td>
                <td class="py-3 px-4 text-sm text-right">${pattern.video_count || 0}</td>
                <td class="py-3 px-4 text-sm text-right">$${formatNumber(pattern.total_revenue || 0)}</td>
                <td class="py-3 px-4 text-sm text-right">$${formatNumber(pattern.avg_revenue_per_video || 0)}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">${pattern.performance_score?.toFixed(1) || 0}</td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Thumbnail Impact Proxy Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-image mr-2" style="color: var(--youtube-red);"></i>
                6. Thumbnail Impact Proxy Score
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <div class="grid grid-cols-2 gap-4">
                    <div>
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Average Score</p>
                        <p class="text-2xl font-bold" style="color: var(--youtube-red);">${thumbnailImpact.average_score?.toFixed(1) || 0}/100</p>
                    </div>
                    <div>
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">High Performing</p>
                        <p class="text-2xl font-bold" style="color: var(--youtube-red);">${thumbnailImpact.high_performing_count || 0}</p>
                    </div>
                </div>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Video</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Views</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Engagement</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Thumbnail Score</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Level</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (thumbnailImpact.video_scores || []).slice(0, 15).forEach((video) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm">${escapeHtml(video.title)}</td>
                <td class="py-3 px-4 text-sm text-right">${formatNumber(video.views || 0)}</td>
                <td class="py-3 px-4 text-sm text-right">${video.engagement_rate?.toFixed(2) || 0}%</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">${video.thumbnail_score?.toFixed(1) || 0}</td>
                <td class="py-3 px-4 text-sm text-right">
                    <span class="px-2 py-1 rounded text-xs" style="background-color: ${video.score_level === 'High' ? '#3fb950' : video.score_level === 'Medium' ? 'var(--warning-yellow)' : '#f85149'}; color: white;">
                        ${video.score_level || 'N/A'}
                    </span>
                </td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Content Consistency Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-link mr-2" style="color: var(--youtube-red);"></i>
                7. Content Consistency Score
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Overall Score</p>
                    <p class="text-3xl font-bold" style="color: var(--youtube-red);">${consistency.score?.toFixed(1) || 0}/100</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${consistency.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Title Consistency</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${consistency.title_consistency?.toFixed(1) || 0}%</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Niche Consistency</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${consistency.niche_consistency?.toFixed(1) || 0}%</p>
                </div>
            </div>
            ${(consistency.common_words || []).length > 0 ? `
            <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2 font-semibold" style="color: var(--text-secondary);">Common Words:</p>
                <div class="flex flex-wrap gap-2">
                    ${consistency.common_words.map(word => `
                        <span class="px-3 py-1 rounded-full text-xs" style="background-color: var(--youtube-red); color: white;">
                            ${escapeHtml(word)}
                        </span>
                    `).join('')}
                </div>
            </div>
            ` : ''}
        </div>
        
        <!-- Trend Adoption Speed Index -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-tachometer-alt mr-2" style="color: var(--youtube-red);"></i>
                8. Trend Adoption Speed Index
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Adoption Index</p>
                    <p class="text-3xl font-bold" style="color: var(--youtube-red);">${trendAdoption.index?.toFixed(1) || 0}/100</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${trendAdoption.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">New Topics</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${trendAdoption.new_topics_count || 0}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Adoption Rate</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${trendAdoption.adoption_rate?.toFixed(1) || 0}%</p>
                </div>
            </div>
        </div>
        
        <!-- Content Saturation Risk Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-exclamation-triangle mr-2" style="color: var(--youtube-red);"></i>
                9. Content Saturation Risk Score
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Saturation Score</p>
                    <p class="text-3xl font-bold" style="color: ${saturationRisk.risk === 'High' ? '#f85149' : saturationRisk.risk === 'Medium' ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${saturationRisk.score?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${saturationRisk.risk || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Similarity Ratio</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${saturationRisk.similarity_ratio?.toFixed(1) || 0}%</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Performance Decline</p>
                    <p class="text-2xl font-bold" style="color: ${(saturationRisk.performance_decline || 0) > 0 ? '#f85149' : '#3fb950'};">
                        ${(saturationRisk.performance_decline || 0) > 0 ? '-' : '+'}${Math.abs(saturationRisk.performance_decline || 0).toFixed(1)}%
                    </p>
                </div>
            </div>
        </div>
        
        <!-- Replicable Content Formula Detector -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-magic mr-2" style="color: var(--youtube-red);"></i>
                10. Replicable Content Formula Detector
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Replicability Score</p>
                        <p class="text-2xl font-bold" style="color: var(--youtube-red);">${replicableFormula.replicability_score?.toFixed(1) || 0}/100</p>
                    </div>
                    <div class="text-right">
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Formulas Detected</p>
                        <p class="text-2xl font-bold" style="color: var(--youtube-red);">${replicableFormula.formulas?.length || 0}</p>
                    </div>
                </div>
            </div>
    `;
    
    if (replicableFormula.detected && replicableFormula.formulas && replicableFormula.formulas.length > 0) {
        html += `<div class="space-y-4">`;
        
        replicableFormula.formulas.forEach((formula) => {
            html += `
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <div class="flex items-start justify-between mb-2">
                        <div>
                            <p class="text-sm font-semibold mb-1" style="color: var(--text-secondary);">${formula.type || 'Pattern'}</p>
                            <p class="text-base" style="color: var(--text-primary);">${escapeHtml(formula.pattern || 'N/A')}</p>
                        </div>
                        <div class="text-right">
                            <p class="text-xs mb-1" style="color: var(--text-muted);">Confidence</p>
                            <p class="text-lg font-bold" style="color: var(--youtube-red);">${formula.confidence?.toFixed(0) || 0}%</p>
                        </div>
                    </div>
                    <p class="text-xs mt-2" style="color: var(--text-muted);">Applied in ${formula.applied_in || 0} top-performing videos</p>
                </div>
            `;
        });
        
        html += `</div>`;
    } else {
        html += `
            <div class="p-4 rounded-lg text-center" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm" style="color: var(--text-muted);">No replicable formulas detected. Need more data to identify patterns.</p>
            </div>
        `;
    }
    
    html += `
        </div>
    `;
    
    contentDiv.innerHTML = html;
}

// Load Monetization Modeling data
async function loadMonetizationModeling() {
    // Show loading
    const loadingDiv = document.getElementById('monetizationModelingLoading');
    const contentDiv = document.getElementById('monetizationModelingContent');
    
    if (loadingDiv) {
        loadingDiv.classList.remove('hidden');
    }
    if (contentDiv) {
        contentDiv.classList.add('hidden');
    }
    
    // Get job ID
    let jobId = currentJobId;
    if (!jobId) {
        const urlParams = new URLSearchParams(window.location.search);
        jobId = urlParams.get('job');
        if (jobId) {
            currentJobId = jobId;
        }
    }
    
    if (!jobId) {
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: var(--warning-yellow);"></i>
                <p class="text-lg" style="color: var(--text-primary);">No analysis job found</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">Please analyze a channel first</p>
            `;
        }
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/analysis/${jobId}/monetization-modeling`);
        if (response.ok) {
            const data = await response.json();
            displayMonetizationModeling(data);
            
            if (loadingDiv) {
                loadingDiv.classList.add('hidden');
            }
            if (contentDiv) {
                contentDiv.classList.remove('hidden');
            }
        } else {
            let errorMessage = 'Failed to load monetization modeling';
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorMessage;
            } catch (e) {
                // Ignore JSON parse errors
            }
            
            console.error('Monetization modeling error:', response.status, errorMessage);
            if (loadingDiv) {
                loadingDiv.innerHTML = `
                    <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                    <p class="text-lg" style="color: var(--text-primary);">Error loading monetization modeling</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">${errorMessage}</p>
                `;
            }
        }
    } catch (error) {
        console.error('Could not load monetization modeling:', error);
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                <p class="text-lg" style="color: var(--text-primary);">Error loading monetization modeling</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">${error.message}</p>
            `;
        }
    }
}

// Display Monetization Modeling
function displayMonetizationModeling(data) {
    const contentDiv = document.getElementById('monetizationModelingContent');
    if (!contentDiv) return;
    
    const ltv = data.subscriber_lifetime_value || {};
    const revenuePer1k = data.revenue_per_1000_subscribers || {};
    const efficiency = data.monetization_efficiency_index || {};
    const revenuePerUpload = data.revenue_per_upload_metric || {};
    const compounding = data.revenue_compounding_rate || {};
    const scaling = data.scaling_potential_score || {};
    const uploadImpact = data.upload_impact_curve || {};
    const acceleration = data.performance_acceleration_indicator || {};
    const correlation = data.growth_revenue_correlation || {};
    const projection = data.long_term_projection || {};
    
    let html = `
        <!-- Summary Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-info-circle mr-2" style="color: var(--youtube-red);"></i>
                Monetization Modeling Summary
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Subscriber LTV</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(ltv.estimated_ltv || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Efficiency Index</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${efficiency.index?.toFixed(1) || 0}/100</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Scaling Potential</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${scaling.score?.toFixed(1) || 0}/100</p>
                </div>
            </div>
        </div>
        
        <!-- Subscriber Lifetime Value -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-user-tie mr-2" style="color: var(--youtube-red);"></i>
                1. Subscriber Lifetime Value (Estimated)
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Estimated LTV</p>
                    <p class="text-3xl font-bold" style="color: var(--youtube-red);">$${formatNumber(ltv.estimated_ltv || 0)}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${ltv.currency || 'USD'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Monthly Revenue/Sub</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">$${formatNumber(ltv.monthly_revenue_per_subscriber || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Retention Period</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${ltv.estimated_retention_months || 0} months</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Revenue/Subscriber</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">$${formatNumber(ltv.revenue_per_subscriber || 0)}</p>
                </div>
            </div>
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-xs" style="color: var(--text-muted);">Method: ${ltv.method || 'N/A'}</p>
            </div>
        </div>
        
        <!-- Revenue Per 1,000 Subscribers -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-users mr-2" style="color: var(--youtube-red);"></i>
                2. Revenue Per 1,000 Subscribers
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Revenue Per 1K</p>
                    <p class="text-3xl font-bold" style="color: var(--youtube-red);">$${formatNumber(revenuePer1k.revenue_per_1k || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Monthly Per 1K</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">$${formatNumber(revenuePer1k.monthly_revenue_per_1k || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Performance</p>
                    <p class="text-xl font-bold" style="color: ${revenuePer1k.performance_level === 'Excellent' ? '#3fb950' : revenuePer1k.performance_level === 'Good' ? 'var(--linkedin-blue)' : 'var(--warning-yellow)'};">
                        ${revenuePer1k.performance_level || 'N/A'}
                    </p>
                </div>
            </div>
            <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm" style="color: var(--text-muted);">
                    Benchmark: $${revenuePer1k.benchmark_low || 0} - $${revenuePer1k.benchmark_high || 0} per 1K subscribers/month
                </p>
            </div>
        </div>
        
        <!-- Monetization Efficiency Index -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-tachometer-alt mr-2" style="color: var(--youtube-red);"></i>
                3. Monetization Efficiency Index
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-6 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Efficiency Index</p>
                    <p class="text-4xl font-bold mb-2" style="color: var(--youtube-red);">${efficiency.index?.toFixed(1) || 0}/100</p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${efficiency.level || 'N/A'}</p>
                </div>
                <div class="p-6 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Component Scores</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Views Score:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${efficiency.components?.views_score?.toFixed(1) || 0}/40</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Upload Score:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${efficiency.components?.upload_score?.toFixed(1) || 0}/30</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Engagement Score:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${efficiency.components?.engagement_score?.toFixed(1) || 0}/30</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Revenue Per Upload Metric -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-upload mr-2" style="color: var(--youtube-red);"></i>
                4. Revenue Per Upload Metric
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Average Revenue/Upload</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(revenuePerUpload.revenue_per_upload || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Recent Revenue/Upload</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">$${formatNumber(revenuePerUpload.recent_revenue_per_upload || 0)}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${revenuePerUpload.trend || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Total Uploads</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${revenuePerUpload.total_uploads || 0}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">Total: $${formatNumber(revenuePerUpload.total_revenue || 0)}</p>
                </div>
            </div>
        </div>
        
        <!-- Revenue Compounding Rate -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-chart-line mr-2" style="color: var(--youtube-red);"></i>
                5. Revenue Compounding Rate
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Compounding Rate</p>
                    <p class="text-3xl font-bold" style="color: ${(compounding.rate || 0) > 0 ? '#3fb950' : '#f85149'};">
                        ${(compounding.rate || 0) > 0 ? '+' : ''}${compounding.rate?.toFixed(2) || 0}%
                    </p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${compounding.trend || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Current Revenue</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(compounding.current_revenue || 0)}</p>
                </div>
            </div>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Projected 6 Months</p>
                    <p class="text-xl font-bold" style="color: var(--youtube-red);">$${formatNumber(compounding.projected_6m || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Projected 12 Months</p>
                    <p class="text-xl font-bold" style="color: var(--youtube-red);">$${formatNumber(compounding.projected_12m || 0)}</p>
                </div>
            </div>
        </div>
        
        <!-- Channel Scaling Potential Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-rocket mr-2" style="color: var(--youtube-red);"></i>
                6. Channel Scaling Potential Score
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-6 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Scaling Potential</p>
                    <p class="text-4xl font-bold mb-2" style="color: var(--youtube-red);">${scaling.score?.toFixed(1) || 0}/100</p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${scaling.level || 'N/A'}</p>
                </div>
                <div class="p-6 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Key Factors</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Upload Consistency:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${scaling.factors?.upload_consistency || 'N/A'}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Revenue Growth:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${scaling.factors?.revenue_growth || 'N/A'}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Engagement Quality:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${scaling.factors?.engagement_quality || 'N/A'}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Upload Impact on Revenue Curve -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-chart-area mr-2" style="color: var(--youtube-red);"></i>
                7. Upload Impact on Revenue Curve
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Correlation Coefficient</p>
                        <p class="text-2xl font-bold" style="color: var(--youtube-red);">${uploadImpact.correlation_coefficient?.toFixed(3) || 0}</p>
                    </div>
                    <div>
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Avg Revenue/Upload</p>
                        <p class="text-xl font-bold" style="color: var(--text-primary);">$${formatNumber(uploadImpact.average_revenue_per_upload || 0)}</p>
                    </div>
                </div>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Period</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Videos</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Total Revenue</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Revenue/Upload</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (uploadImpact.curve_data || []).forEach((period) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm font-semibold">Period ${period.period || 0}</td>
                <td class="py-3 px-4 text-sm text-right">${period.video_count || 0}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">$${formatNumber(period.total_revenue || 0)}</td>
                <td class="py-3 px-4 text-sm text-right">$${formatNumber(period.revenue_per_upload || 0)}</td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
            ${(uploadImpact.insights || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Insights:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${uploadImpact.insights.map(insight => `<li class="text-sm" style="color: var(--text-primary);">${insight}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Performance Acceleration Indicator -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-tachometer-alt mr-2" style="color: var(--youtube-red);"></i>
                8. Performance Acceleration Indicator
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Acceleration Indicator</p>
                    <p class="text-3xl font-bold" style="color: ${(acceleration.indicator || 0) > 0 ? '#3fb950' : '#f85149'};">
                        ${(acceleration.indicator || 0) > 0 ? '+' : ''}${acceleration.indicator?.toFixed(1) || 0}
                    </p>
                    <p class="text-lg font-semibold mt-2" style="color: var(--text-primary);">${acceleration.status || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Acceleration Rate</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">
                        ${(acceleration.acceleration_rate || 0) > 0 ? '+' : ''}${acceleration.acceleration_rate?.toFixed(2) || 0}%
                    </p>
                    <div class="mt-3 space-y-1">
                        <p class="text-xs" style="color: var(--text-muted);">Recent Avg: ${formatNumber(acceleration.recent_avg_views || 0)}</p>
                        <p class="text-xs" style="color: var(--text-muted);">Older Avg: ${formatNumber(acceleration.older_avg_views || 0)}</p>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Growth vs Revenue Correlation Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-project-diagram mr-2" style="color: var(--youtube-red);"></i>
                9. Growth vs Revenue Correlation Score
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Correlation Score</p>
                    <p class="text-3xl font-bold" style="color: var(--youtube-red);">${correlation.score?.toFixed(1) || 0}/100</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${correlation.correlation || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Coefficient</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${correlation.correlation_coefficient?.toFixed(3) || 0}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Avg Growth Rates</p>
                    <p class="text-sm" style="color: var(--text-muted);">Views: ${(correlation.views_growth_avg || 0) > 0 ? '+' : ''}${correlation.views_growth_avg?.toFixed(1) || 0}%</p>
                    <p class="text-sm" style="color: var(--text-muted);">Revenue: ${(correlation.revenue_growth_avg || 0) > 0 ? '+' : ''}${correlation.revenue_growth_avg?.toFixed(1) || 0}%</p>
                </div>
            </div>
        </div>
        
        <!-- Long-Term Revenue Projection -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-crystal-ball mr-2" style="color: var(--youtube-red);"></i>
                10. Long-Term Revenue Projection (3-12 Months)
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <div class="flex items-center justify-between">
                    <div>
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Current Monthly Revenue</p>
                        <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(projection.current_monthly_revenue || 0)}</p>
                    </div>
                    <div class="text-right">
                        <p class="text-sm mb-2" style="color: var(--text-secondary);">Growth Rate</p>
                        <p class="text-xl font-bold" style="color: var(--youtube-red);">
                            ${(projection.growth_rate_percentage || 0) > 0 ? '+' : ''}${projection.growth_rate_percentage?.toFixed(2) || 0}%
                        </p>
                    </div>
                </div>
            </div>
            
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Conservative Scenario</p>
                    <div class="space-y-2">
                        <div>
                            <p class="text-xs mb-1" style="color: var(--text-muted);">3 Months</p>
                            <p class="text-lg font-bold" style="color: var(--text-primary);">$${formatNumber(projection.projections?.['3_months_conservative'] || 0)}</p>
                        </div>
                        <div>
                            <p class="text-xs mb-1" style="color: var(--text-muted);">6 Months</p>
                            <p class="text-lg font-bold" style="color: var(--text-primary);">$${formatNumber(projection.projections?.['6_months_conservative'] || 0)}</p>
                        </div>
                        <div>
                            <p class="text-xs mb-1" style="color: var(--text-muted);">12 Months</p>
                            <p class="text-lg font-bold" style="color: var(--text-primary);">$${formatNumber(projection.projections?.['12_months_conservative'] || 0)}</p>
                        </div>
                    </div>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Moderate Scenario</p>
                    <div class="space-y-2">
                        <div>
                            <p class="text-xs mb-1" style="color: var(--text-muted);">3 Months</p>
                            <p class="text-lg font-bold" style="color: var(--youtube-red);">$${formatNumber(projection.projections?.['3_months_moderate'] || 0)}</p>
                        </div>
                        <div>
                            <p class="text-xs mb-1" style="color: var(--text-muted);">6 Months</p>
                            <p class="text-lg font-bold" style="color: var(--youtube-red);">$${formatNumber(projection.projections?.['6_months_moderate'] || 0)}</p>
                        </div>
                        <div>
                            <p class="text-xs mb-1" style="color: var(--text-muted);">12 Months</p>
                            <p class="text-lg font-bold" style="color: var(--youtube-red);">$${formatNumber(projection.projections?.['12_months_moderate'] || 0)}</p>
                        </div>
                    </div>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Optimistic Scenario</p>
                    <div class="space-y-2">
                        <div>
                            <p class="text-xs mb-1" style="color: var(--text-muted);">3 Months</p>
                            <p class="text-lg font-bold" style="color: #3fb950;">$${formatNumber(projection.projections?.['3_months_optimistic'] || 0)}</p>
                        </div>
                        <div>
                            <p class="text-xs mb-1" style="color: var(--text-muted);">6 Months</p>
                            <p class="text-lg font-bold" style="color: #3fb950;">$${formatNumber(projection.projections?.['6_months_optimistic'] || 0)}</p>
                        </div>
                        <div>
                            <p class="text-xs mb-1" style="color: var(--text-muted);">12 Months</p>
                            <p class="text-lg font-bold" style="color: #3fb950;">$${formatNumber(projection.projections?.['12_months_optimistic'] || 0)}</p>
                        </div>
                    </div>
                </div>
            </div>
            
            <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2 font-semibold" style="color: var(--text-secondary);">Total Projected Revenue (Conservative)</p>
                <div class="grid grid-cols-3 gap-4">
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">3 Months Total</p>
                        <p class="text-xl font-bold" style="color: var(--youtube-red);">$${formatNumber(projection.total_projected?.['3_months'] || 0)}</p>
                    </div>
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">6 Months Total</p>
                        <p class="text-xl font-bold" style="color: var(--youtube-red);">$${formatNumber(projection.total_projected?.['6_months'] || 0)}</p>
                    </div>
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">12 Months Total</p>
                        <p class="text-xl font-bold" style="color: var(--youtube-red);">$${formatNumber(projection.total_projected?.['12_months'] || 0)}</p>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    contentDiv.innerHTML = html;
}

// Load Geographic Intelligence data
async function loadGeographicIntelligence() {
    // Show loading
    const loadingDiv = document.getElementById('geographicIntelligenceLoading');
    const contentDiv = document.getElementById('geographicIntelligenceContent');
    
    if (loadingDiv) {
        loadingDiv.classList.remove('hidden');
    }
    if (contentDiv) {
        contentDiv.classList.add('hidden');
    }
    
    // Get job ID
    let jobId = currentJobId;
    if (!jobId) {
        const urlParams = new URLSearchParams(window.location.search);
        jobId = urlParams.get('job');
        if (jobId) {
            currentJobId = jobId;
        }
    }
    
    if (!jobId) {
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: var(--warning-yellow);"></i>
                <p class="text-lg" style="color: var(--text-primary);">No analysis job found</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">Please analyze a channel first</p>
            `;
        }
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/analysis/${jobId}/geographic-intelligence`);
        if (response.ok) {
            const data = await response.json();
            displayGeographicIntelligence(data);
            
            if (loadingDiv) {
                loadingDiv.classList.add('hidden');
            }
            if (contentDiv) {
                contentDiv.classList.remove('hidden');
            }
        } else {
            let errorMessage = 'Failed to load geographic intelligence';
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorMessage;
            } catch (e) {
                // Ignore JSON parse errors
            }
            
            console.error('Geographic intelligence error:', response.status, errorMessage);
            if (loadingDiv) {
                loadingDiv.innerHTML = `
                    <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                    <p class="text-lg" style="color: var(--text-primary);">Error loading geographic intelligence</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">${errorMessage}</p>
                `;
            }
        }
    } catch (error) {
        console.error('Could not load geographic intelligence:', error);
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                <p class="text-lg" style="color: var(--text-primary);">Error loading geographic intelligence</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">${error.message}</p>
            `;
        }
    }
}

// Display Geographic Intelligence
function displayGeographicIntelligence(data) {
    const contentDiv = document.getElementById('geographicIntelligenceContent');
    if (!contentDiv) return;
    
    const geoRPM = data.geo_weighted_rpm || {};
    const primaryMarket = data.primary_market_revenue || {};
    const highValueMarkets = data.high_value_markets || {};
    const sensitivity = data.geo_sensitivity_score || {};
    const language = data.language_audience_inference || {};
    const expansion = data.expansion_opportunity_score || {};
    const regional = data.regional_benchmark || {};
    const multipliers = data.country_multipliers || {};
    const international = data.international_growth_index || {};
    const dependency = data.market_dependency_risk || {};
    
    let html = `
        <!-- Summary Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-info-circle mr-2" style="color: var(--youtube-red);"></i>
                Geographic Intelligence Summary
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Geo-Weighted RPM</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${geoRPM.weighted_rpm?.toFixed(2) || 0}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Primary Market</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${primaryMarket.primary_market || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">International Growth</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${international.index?.toFixed(1) || 0}/100</p>
                </div>
            </div>
        </div>
        
        <!-- Geo-Weighted RPM Engine -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-map-marked-alt mr-2" style="color: var(--youtube-red);"></i>
                1. Geo-Weighted RPM Engine
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 mb-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Geo-Weighted RPM</p>
                    <p class="text-3xl font-bold" style="color: var(--youtube-red);">$${geoRPM.weighted_rpm?.toFixed(2) || 0}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">vs Standard: $${geoRPM.standard_rpm?.toFixed(2) || 0}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Difference</p>
                    <p class="text-2xl font-bold" style="color: ${(geoRPM.difference_percentage || 0) > 0 ? '#3fb950' : '#f85149'};">
                        ${(geoRPM.difference_percentage || 0) > 0 ? '+' : ''}${geoRPM.difference_percentage?.toFixed(2) || 0}%
                    </p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">Geo-Weighted Revenue: $${formatNumber(geoRPM.geo_weighted_revenue || 0)}</p>
                </div>
            </div>
            <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2 font-semibold" style="color: var(--text-secondary);">Estimated Distribution:</p>
                <div class="grid grid-cols-2 md:grid-cols-5 gap-2">
    `;
    
    const distribution = geoRPM.estimated_distribution || {};
    for (const [country, share] of Object.entries(distribution)) {
        html += `
            <div class="text-center">
                <p class="text-xs" style="color: var(--text-muted);">${country}</p>
                <p class="text-sm font-semibold" style="color: var(--text-primary);">${(share * 100).toFixed(1)}%</p>
            </div>
        `;
    }
    
    html += `
                </div>
            </div>
        </div>
        
        <!-- Primary Market Revenue Estimator -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-flag mr-2" style="color: var(--youtube-red);"></i>
                2. Primary Market Revenue Estimator
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Primary Market</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${primaryMarket.primary_market || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Market Share</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">${primaryMarket.market_share?.toFixed(1) || 0}%</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Estimated RPM</p>
                    <p class="text-2xl font-bold" style="color: var(--text-primary);">$${primaryMarket.rpm?.toFixed(2) || 0}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Estimated Revenue</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(primaryMarket.estimated_revenue || 0)}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${primaryMarket.revenue_percentage?.toFixed(1) || 0}% of total</p>
                </div>
            </div>
        </div>
        
        <!-- High-Value Market Detection -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-star mr-2" style="color: var(--youtube-red);"></i>
                3. High-Value Market Detection
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2" style="color: var(--text-secondary);">Total High-Value Revenue</p>
                <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(highValueMarkets.total_high_value_revenue || 0)}</p>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Country</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">RPM Multiplier</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Estimated RPM</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Est. Revenue</th>
                            <th class="text-center py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Tier</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (highValueMarkets.high_value_markets || []).forEach((market) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm font-semibold">${market.country}</td>
                <td class="py-3 px-4 text-sm text-right">${market.rpm_multiplier?.toFixed(3) || 0}</td>
                <td class="py-3 px-4 text-sm text-right">$${market.estimated_rpm?.toFixed(2) || 0}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">$${formatNumber(market.estimated_revenue || 0)}</td>
                <td class="py-3 px-4 text-sm text-center">
                    <span class="px-2 py-1 rounded text-xs" style="background-color: ${market.value_tier === 'Tier 1' ? '#3fb950' : market.value_tier === 'Tier 2' ? 'var(--linkedin-blue)' : 'var(--warning-yellow)'}; color: white;">
                        ${market.value_tier || 'N/A'}
                    </span>
                </td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Geo-Based Revenue Sensitivity Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-exclamation-triangle mr-2" style="color: var(--youtube-red);"></i>
                4. Geo-Based Revenue Sensitivity Score
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Sensitivity Score</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${sensitivity.score >= 70 ? '#f85149' : sensitivity.score >= 40 ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${sensitivity.score?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${sensitivity.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">RPM Scenarios</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Current RPM:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">$${sensitivity.current_rpm?.toFixed(2) || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Worst Case:</span>
                            <span class="font-semibold" style="color: #f85149;">$${sensitivity.worst_case_rpm?.toFixed(2) || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Best Case:</span>
                            <span class="font-semibold" style="color: #3fb950;">$${sensitivity.best_case_rpm?.toFixed(2) || 0}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Language-Based Audience Inference -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-language mr-2" style="color: var(--youtube-red);"></i>
                5. Language-Based Audience Inference
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2" style="color: var(--text-secondary);">Primary Language</p>
                <p class="text-2xl font-bold" style="color: var(--youtube-red);">${language.primary_language || 'Unknown'}</p>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Language</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Share</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Est. Views</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Est. RPM</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Est. Revenue</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (language.language_revenue || []).forEach((lang) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm font-semibold">${lang.language}</td>
                <td class="py-3 px-4 text-sm text-right">${lang.estimated_share?.toFixed(1) || 0}%</td>
                <td class="py-3 px-4 text-sm text-right">${formatNumber(lang.estimated_views || 0)}</td>
                <td class="py-3 px-4 text-sm text-right">$${lang.estimated_rpm?.toFixed(2) || 0}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">$${formatNumber(lang.estimated_revenue || 0)}</td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Market Expansion Opportunity Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-expand-arrows-alt mr-2" style="color: var(--youtube-red);"></i>
                6. Market Expansion Opportunity Score
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Opportunity Score</p>
                    <p class="text-4xl font-bold mb-2" style="color: var(--youtube-red);">${expansion.score?.toFixed(1) || 0}/100</p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${expansion.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Key Factors</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Market Concentration:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${expansion.factors?.market_concentration?.toFixed(1) || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Untapped Markets:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${expansion.factors?.untapped_high_value_markets || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Growth Potential:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${expansion.factors?.growth_potential || 'N/A'}</span>
                        </div>
                    </div>
                </div>
            </div>
            ${(expansion.recommendations || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Recommendations:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${expansion.recommendations.map(rec => `<li class="text-sm" style="color: var(--text-primary);">${rec}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Regional Revenue Benchmark -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-globe-americas mr-2" style="color: var(--youtube-red);"></i>
                7. Regional Revenue Benchmark
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm mb-2" style="color: var(--text-secondary);">Top Region</p>
                <p class="text-2xl font-bold" style="color: var(--youtube-red);">${regional.top_region || 'N/A'}</p>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Region</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Countries</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Est. RPM</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Est. Views</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Est. Revenue</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Share</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (regional.regions || []).forEach((region) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm font-semibold">${region.region}</td>
                <td class="py-3 px-4 text-sm text-right">${region.countries_count || 0}</td>
                <td class="py-3 px-4 text-sm text-right">$${region.estimated_rpm?.toFixed(2) || 0}</td>
                <td class="py-3 px-4 text-sm text-right">${formatNumber(region.estimated_views || 0)}</td>
                <td class="py-3 px-4 text-sm text-right font-semibold" style="color: var(--youtube-red);">$${formatNumber(region.estimated_revenue || 0)}</td>
                <td class="py-3 px-4 text-sm text-right">${region.revenue_percentage?.toFixed(1) || 0}%</td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- Country Revenue Multiplier Database -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-database mr-2" style="color: var(--youtube-red);"></i>
                8. Country Revenue Multiplier Database
            </h2>
            <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Total Countries</p>
                        <p class="text-lg font-bold" style="color: var(--youtube-red);">${multipliers.total_countries || 0}</p>
                    </div>
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Tier 1</p>
                        <p class="text-lg font-bold" style="color: #3fb950;">${multipliers.tier_distribution?.tier_1 || 0}</p>
                    </div>
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Tier 2</p>
                        <p class="text-lg font-bold" style="color: var(--youtube-red);">${multipliers.tier_distribution?.tier_2 || 0}</p>
                    </div>
                    <div>
                        <p class="text-xs mb-1" style="color: var(--text-muted);">Tier 3</p>
                        <p class="text-lg font-bold" style="color: var(--warning-yellow);">${multipliers.tier_distribution?.tier_3 || 0}</p>
                    </div>
                </div>
            </div>
            <div class="overflow-x-auto">
                <table class="w-full" style="color: var(--text-primary);">
                    <thead>
                        <tr style="border-bottom: 1px solid var(--dark-border);">
                            <th class="text-left py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Country</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Multiplier</th>
                            <th class="text-right py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Est. RPM</th>
                            <th class="text-center py-3 px-4 text-sm font-semibold" style="color: var(--text-secondary);">Tier</th>
                        </tr>
                    </thead>
                    <tbody>
    `;
    
    (multipliers.countries || []).slice(0, 30).forEach((country) => {
        html += `
            <tr style="border-bottom: 1px solid var(--dark-border);" onmouseover="this.style.backgroundColor='var(--dark-surface)'" onmouseout="this.style.backgroundColor='transparent'">
                <td class="py-3 px-4 text-sm font-semibold">${country.country}</td>
                <td class="py-3 px-4 text-sm text-right">${country.rpm_multiplier?.toFixed(3) || 0}</td>
                <td class="py-3 px-4 text-sm text-right">$${country.estimated_rpm?.toFixed(2) || 0}</td>
                <td class="py-3 px-4 text-sm text-center">
                    <span class="px-2 py-1 rounded text-xs" style="background-color: ${country.tier === 'Tier 1' ? '#3fb950' : country.tier === 'Tier 2' ? 'var(--linkedin-blue)' : country.tier === 'Tier 3' ? 'var(--warning-yellow)' : '#f85149'}; color: white;">
                        ${country.tier || 'N/A'}
                    </span>
                </td>
            </tr>
        `;
    });
    
    html += `
                    </tbody>
                </table>
            </div>
        </div>
        
        <!-- International Growth Potential Index -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-rocket mr-2" style="color: var(--youtube-red);"></i>
                9. International Growth Potential Index
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Growth Index</p>
                    <p class="text-4xl font-bold mb-2" style="color: var(--youtube-red);">${international.index?.toFixed(1) || 0}/100</p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${international.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Key Metrics</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">International Share:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${international.factors?.international_share?.toFixed(1) || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">High-Value Penetration:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${international.factors?.high_value_penetration?.toFixed(1) || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Language Diversity:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${international.factors?.language_diversity || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Regional Coverage:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${international.factors?.regional_coverage || 0}</span>
                        </div>
                    </div>
                </div>
            </div>
            ${(international.growth_opportunities || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Growth Opportunities:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${international.growth_opportunities.map(opp => `<li class="text-sm" style="color: var(--text-primary);">${opp}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Market Dependency Risk Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-shield-alt mr-2" style="color: var(--youtube-red);"></i>
                10. Market Dependency Risk Score
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Risk Score</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${dependency.score >= 70 ? '#f85149' : dependency.score >= 50 ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${dependency.score?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${dependency.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Risk Factors</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Concentration Risk:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${dependency.risk_factors?.concentration_risk?.toFixed(1) || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Value Risk:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${dependency.risk_factors?.value_risk?.toFixed(1) || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Diversity Risk:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${dependency.risk_factors?.diversity_risk?.toFixed(1) || 0}</span>
                        </div>
                    </div>
                </div>
            </div>
            ${(dependency.mitigation_strategies || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Mitigation Strategies:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${dependency.mitigation_strategies.map(strategy => `<li class="text-sm" style="color: var(--text-primary);">${strategy}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
    `;
    
    contentDiv.innerHTML = html;
}

// Load Risk & Stability Analysis data
async function loadRiskStabilityAnalysis() {
    // Show loading
    const loadingDiv = document.getElementById('riskStabilityLoading');
    const contentDiv = document.getElementById('riskStabilityContent');
    
    if (loadingDiv) {
        loadingDiv.classList.remove('hidden');
    }
    if (contentDiv) {
        contentDiv.classList.add('hidden');
    }
    
    // Get job ID
    let jobId = currentJobId;
    if (!jobId) {
        const urlParams = new URLSearchParams(window.location.search);
        jobId = urlParams.get('job');
        if (jobId) {
            currentJobId = jobId;
        }
    }
    
    if (!jobId) {
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: var(--warning-yellow);"></i>
                <p class="text-lg" style="color: var(--text-primary);">No analysis job found</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">Please analyze a channel first</p>
            `;
        }
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/analysis/${jobId}/risk-stability`);
        if (response.ok) {
            const data = await response.json();
            displayRiskStabilityAnalysis(data);
            
            if (loadingDiv) {
                loadingDiv.classList.add('hidden');
            }
            if (contentDiv) {
                contentDiv.classList.remove('hidden');
            }
        } else {
            let errorMessage = 'Failed to load risk and stability analysis';
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorMessage;
            } catch (e) {
                // Ignore JSON parse errors
            }
            
            console.error('Risk and stability analysis error:', response.status, errorMessage);
            if (loadingDiv) {
                loadingDiv.innerHTML = `
                    <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                    <p class="text-lg" style="color: var(--text-primary);">Error loading risk and stability analysis</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">${errorMessage}</p>
                `;
            }
        }
    } catch (error) {
        console.error('Could not load risk and stability analysis:', error);
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                <p class="text-lg" style="color: var(--text-primary);">Error loading risk and stability analysis</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">${error.message}</p>
            `;
        }
    }
}

// Display Risk & Stability Analysis
function displayRiskStabilityAnalysis(data) {
    const contentDiv = document.getElementById('riskStabilityContent');
    if (!contentDiv) return;
    
    const revenueDependency = data.revenue_dependency_risk || {};
    const viralDependency = data.viral_dependency_index || {};
    const shortsDependency = data.shorts_dependency_risk || {};
    const uploadInconsistency = data.upload_inconsistency_risk || {};
    const revenueDrop = data.revenue_drop_warning || {};
    const stability = data.channel_stability_score || {};
    const contentConcentration = data.content_concentration_risk || {};
    const engagementDecline = data.engagement_decline_alert || {};
    const monetizationFragility = data.monetization_fragility_index || {};
    const revenueDiversification = data.revenue_diversification_score || {};
    
    let html = `
        <!-- Summary Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-info-circle mr-2" style="color: var(--youtube-red);"></i>
                Risk & Stability Analysis Summary
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Overall Risk Score</p>
                    <p class="text-2xl font-bold" style="color: ${data.summary?.overall_risk_score >= 60 ? '#f85149' : data.summary?.overall_risk_score >= 40 ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${data.summary?.overall_risk_score?.toFixed(1) || 0}/100
                    </p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Channel Stability</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${stability.score?.toFixed(1) || 0}/100</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Revenue Diversification</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${revenueDiversification.score?.toFixed(1) || 0}/100</p>
                </div>
            </div>
        </div>
        
        <!-- Revenue Dependency Risk Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-exclamation-triangle mr-2" style="color: var(--youtube-red);"></i>
                1. Revenue Dependency Risk Score
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Risk Score</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${revenueDependency.score >= 60 ? '#f85149' : revenueDependency.score >= 40 ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${revenueDependency.score?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${revenueDependency.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Key Metrics</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Top 10% Share:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${revenueDependency.top_10_percent_share?.toFixed(1) || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Total Revenue:</span>
                            <span class="font-semibold" style="color: var(--youtube-red);">$${formatNumber(revenueDependency.total_revenue || 0)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Top Videos:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${revenueDependency.top_videos_count || 0}</span>
                        </div>
                    </div>
                </div>
            </div>
            ${(revenueDependency.recommendations || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Recommendations:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${revenueDependency.recommendations.map(rec => `<li class="text-sm" style="color: var(--text-primary);">${rec}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Viral Dependency Index -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-fire mr-2" style="color: var(--youtube-red);"></i>
                2. Viral Dependency Index
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Dependency Index</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${viralDependency.index >= 50 ? '#f85149' : viralDependency.index >= 30 ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${viralDependency.index?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${viralDependency.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Metrics</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Viral Views:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${viralDependency.viral_views_percentage?.toFixed(1) || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Viral Revenue:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${viralDependency.viral_revenue_percentage?.toFixed(1) || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Viral Videos:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${viralDependency.viral_videos_count || 0} / ${viralDependency.total_videos || 0}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Shorts Dependency Risk Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-video mr-2" style="color: var(--youtube-red);"></i>
                3. Shorts Dependency Risk Score
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Risk Score</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${shortsDependency.score >= 60 ? '#f85149' : shortsDependency.score >= 30 ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${shortsDependency.score?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${shortsDependency.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Content Breakdown</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Shorts Revenue Share:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${shortsDependency.shorts_revenue_share?.toFixed(1) || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Shorts Count:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${shortsDependency.shorts_count || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Long-Form Count:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${shortsDependency.long_form_count || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Shorts Revenue:</span>
                            <span class="font-semibold" style="color: var(--youtube-red);">$${formatNumber(shortsDependency.shorts_revenue || 0)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Long-Form Revenue:</span>
                            <span class="font-semibold" style="color: var(--youtube-red);">$${formatNumber(shortsDependency.long_form_revenue || 0)}</span>
                        </div>
                    </div>
                </div>
            </div>
            ${(shortsDependency.recommendations || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Recommendations:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${shortsDependency.recommendations.map(rec => `<li class="text-sm" style="color: var(--text-primary);">${rec}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Upload Inconsistency Risk -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-calendar-times mr-2" style="color: var(--youtube-red);"></i>
                4. Upload Inconsistency Risk
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Risk Score</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${uploadInconsistency.score >= 60 ? '#f85149' : uploadInconsistency.score >= 40 ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${uploadInconsistency.score?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${uploadInconsistency.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Consistency Metrics</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Avg Gap (Days):</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${uploadInconsistency.average_gap_days?.toFixed(1) || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Gap Std Dev:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${uploadInconsistency.gap_std?.toFixed(1) || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Coefficient of Variation:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${uploadInconsistency.coefficient_of_variation?.toFixed(1) || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Total Videos:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${uploadInconsistency.total_videos || 0}</span>
                        </div>
                    </div>
                </div>
            </div>
            ${(uploadInconsistency.recommendations || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Recommendations:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${uploadInconsistency.recommendations.map(rec => `<li class="text-sm" style="color: var(--text-primary);">${rec}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Revenue Drop Early Warning System -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-bell mr-2" style="color: var(--youtube-red);"></i>
                5. Revenue Drop Early Warning System
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border); border-left: 4px solid ${revenueDrop.alert_color === 'red' ? '#f85149' : revenueDrop.alert_color === 'orange' ? 'var(--warning-yellow)' : revenueDrop.alert_color === 'yellow' ? 'var(--warning-yellow)' : '#3fb950'};">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Warning Level</p>
                    <p class="text-3xl font-bold mb-2" style="color: ${revenueDrop.alert_color === 'red' ? '#f85149' : revenueDrop.alert_color === 'orange' ? 'var(--warning-yellow)' : revenueDrop.alert_color === 'yellow' ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${revenueDrop.warning_level || 'N/A'}
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${revenueDrop.trend || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Revenue Comparison</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Drop Percentage:</span>
                            <span class="font-semibold" style="color: ${(revenueDrop.drop_percentage || 0) > 0 ? '#f85149' : '#3fb950'};">
                                ${(revenueDrop.drop_percentage || 0) > 0 ? '-' : '+'}${Math.abs(revenueDrop.drop_percentage || 0).toFixed(1)}%
                            </span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Recent Revenue:</span>
                            <span class="font-semibold" style="color: var(--youtube-red);">$${formatNumber(revenueDrop.recent_revenue || 0)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Older Revenue:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">$${formatNumber(revenueDrop.older_revenue || 0)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Recent Videos:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${revenueDrop.recent_videos_count || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Older Videos:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${revenueDrop.older_videos_count || 0}</span>
                        </div>
                    </div>
                </div>
            </div>
            ${(revenueDrop.recommendations || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Recommendations:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${revenueDrop.recommendations.map(rec => `<li class="text-sm" style="color: var(--text-primary);">${rec}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Channel Stability Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-shield-alt mr-2" style="color: var(--youtube-red);"></i>
                6. Channel Stability Score
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Stability Score</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${stability.score >= 80 ? '#3fb950' : stability.score >= 60 ? 'var(--linkedin-blue)' : stability.score >= 40 ? 'var(--warning-yellow)' : '#f85149'};">
                        ${stability.score?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${stability.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Component Scores</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Upload Consistency:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${stability.components?.upload_consistency?.toFixed(1) || 0}/100</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Revenue Diversification:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${stability.components?.revenue_diversification?.toFixed(1) || 0}/100</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Engagement Stability:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${stability.components?.engagement_stability?.toFixed(1) || 0}/100</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Content Diversity:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${stability.components?.content_diversity?.toFixed(1) || 0}/100</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Content Concentration Risk -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-layer-group mr-2" style="color: var(--youtube-red);"></i>
                7. Content Concentration Risk
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Risk Score</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${contentConcentration.score >= 60 ? '#f85149' : contentConcentration.score >= 40 ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${contentConcentration.score?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${contentConcentration.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Content Analysis</p>
                    <div class="space-y-2">
                        <div>
                            <p class="text-xs mb-1" style="color: var(--text-muted);">Top Words:</p>
                            <div class="flex flex-wrap gap-2">
                                ${(contentConcentration.top_words || []).slice(0, 5).map(word => `
                                    <span class="px-2 py-1 rounded text-xs" style="background-color: var(--youtube-red); color: white;">
                                        ${escapeHtml(word)}
                                    </span>
                                `).join('')}
                            </div>
                        </div>
                        <div class="flex justify-between mt-2">
                            <span style="color: var(--text-muted);">Concentration Ratio:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${contentConcentration.concentration_ratio?.toFixed(1) || 0}%</span>
                        </div>
                    </div>
                </div>
            </div>
            ${(contentConcentration.recommendations || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Recommendations:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${contentConcentration.recommendations.map(rec => `<li class="text-sm" style="color: var(--text-primary);">${rec}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Engagement Decline Alert -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-chart-line mr-2" style="color: var(--youtube-red);"></i>
                8. Engagement Decline Alert
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border); border-left: 4px solid ${engagementDecline.alert_level === 'Critical Alert' ? '#f85149' : engagementDecline.alert_level === 'High Alert' ? 'var(--warning-yellow)' : engagementDecline.alert_level === 'Moderate Alert' ? 'var(--warning-yellow)' : '#3fb950'};">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Alert Level</p>
                    <p class="text-3xl font-bold mb-2" style="color: ${engagementDecline.alert_level === 'Critical Alert' ? '#f85149' : engagementDecline.alert_level === 'High Alert' ? 'var(--warning-yellow)' : engagementDecline.alert_level === 'Moderate Alert' ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${engagementDecline.alert_level || 'N/A'}
                    </p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">Decline: ${(engagementDecline.decline_percentage || 0) > 0 ? '-' : '+'}${Math.abs(engagementDecline.decline_percentage || 0).toFixed(1)}%</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Engagement Rates</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Recent Rate:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${engagementDecline.recent_engagement_rate?.toFixed(2) || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Older Rate:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${engagementDecline.older_engagement_rate?.toFixed(2) || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Recent Videos:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${engagementDecline.recent_videos_count || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Older Videos:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${engagementDecline.older_videos_count || 0}</span>
                        </div>
                    </div>
                </div>
            </div>
            ${(engagementDecline.recommendations || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Recommendations:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${engagementDecline.recommendations.map(rec => `<li class="text-sm" style="color: var(--text-primary);">${rec}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Monetization Fragility Index -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-exclamation-circle mr-2" style="color: var(--youtube-red);"></i>
                9. Monetization Fragility Index
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Fragility Index</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${monetizationFragility.index >= 70 ? '#f85149' : monetizationFragility.index >= 50 ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${monetizationFragility.index?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${monetizationFragility.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Component Risks</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Revenue Dependency:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${monetizationFragility.components?.revenue_dependency?.toFixed(1) || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Viral Dependency:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${monetizationFragility.components?.viral_dependency?.toFixed(1) || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Shorts Dependency:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${monetizationFragility.components?.shorts_dependency?.toFixed(1) || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Upload Consistency:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${monetizationFragility.components?.upload_consistency?.toFixed(1) || 0}</span>
                        </div>
                    </div>
                </div>
            </div>
            ${(monetizationFragility.recommendations || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Recommendations:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${monetizationFragility.recommendations.map(rec => `<li class="text-sm" style="color: var(--text-primary);">${rec}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Revenue Diversification Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-chart-pie mr-2" style="color: var(--youtube-red);"></i>
                10. Revenue Diversification Score
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Diversification Score</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${revenueDiversification.score >= 80 ? '#3fb950' : revenueDiversification.score >= 60 ? 'var(--linkedin-blue)' : revenueDiversification.score >= 40 ? 'var(--warning-yellow)' : '#f85149'};">
                        ${revenueDiversification.score?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${revenueDiversification.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Metrics</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Gini Coefficient:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${revenueDiversification.gini_coefficient?.toFixed(3) || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Total Videos:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${revenueDiversification.total_videos || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Total Revenue:</span>
                            <span class="font-semibold" style="color: var(--youtube-red);">$${formatNumber(revenueDiversification.total_revenue || 0)}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    contentDiv.innerHTML = html;
}

// Load Competitive Intelligence data
async function loadCompetitiveIntelligence() {
    // Show loading
    const loadingDiv = document.getElementById('competitiveIntelligenceLoading');
    const contentDiv = document.getElementById('competitiveIntelligenceContent');
    
    if (loadingDiv) {
        loadingDiv.classList.remove('hidden');
    }
    if (contentDiv) {
        contentDiv.classList.add('hidden');
    }
    
    // Get job ID
    let jobId = currentJobId;
    if (!jobId) {
        const urlParams = new URLSearchParams(window.location.search);
        jobId = urlParams.get('job');
        if (jobId) {
            currentJobId = jobId;
        }
    }
    
    if (!jobId) {
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: var(--warning-yellow);"></i>
                <p class="text-lg" style="color: var(--text-primary);">No analysis job found</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">Please analyze a channel first</p>
            `;
        }
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/analysis/${jobId}/competitive-intelligence`);
        if (response.ok) {
            const data = await response.json();
            displayCompetitiveIntelligence(data);
            
            if (loadingDiv) {
                loadingDiv.classList.add('hidden');
            }
            if (contentDiv) {
                contentDiv.classList.remove('hidden');
            }
        } else {
            let errorMessage = 'Failed to load competitive intelligence';
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorMessage;
            } catch (e) {
                // Ignore JSON parse errors
            }
            
            console.error('Competitive intelligence error:', response.status, errorMessage);
            if (loadingDiv) {
                loadingDiv.innerHTML = `
                    <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                    <p class="text-lg" style="color: var(--text-primary);">Error loading competitive intelligence</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">${errorMessage}</p>
                `;
            }
        }
    } catch (error) {
        console.error('Could not load competitive intelligence:', error);
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                <p class="text-lg" style="color: var(--text-primary);">Error loading competitive intelligence</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">${error.message}</p>
            `;
        }
    }
}

// Display Competitive Intelligence
function displayCompetitiveIntelligence(data) {
    const contentDiv = document.getElementById('competitiveIntelligenceContent');
    if (!contentDiv) return;
    
    const revenueBenchmark = data.revenue_benchmark || {};
    const revenueGap = data.revenue_gap_analysis || {};
    const marketPosition = data.market_position_score || {};
    const nicheDominance = data.niche_dominance_indicator || {};
    const strategicAdvantage = data.strategic_advantage_index || {};
    const growthComparison = data.growth_comparison || {};
    const engagementBenchmark = data.engagement_benchmark || {};
    const uploadStrategy = data.upload_strategy_comparison || {};
    const topicOverlap = data.topic_overlap_analysis || {};
    const competitiveThreat = data.competitive_threat_level || {};
    
    let html = `
        <!-- Summary Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-info-circle mr-2" style="color: var(--youtube-red);"></i>
                Competitive Intelligence Summary
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Market Position</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${marketPosition.position || 'Unknown'}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">Score: ${marketPosition.score?.toFixed(1) || 0}/100</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Niche Dominance</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${nicheDominance.level || 'N/A'}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${data.summary?.inferred_niche || 'Unknown'} niche</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Competitive Threat</p>
                    <p class="text-2xl font-bold" style="color: ${competitiveThreat.score >= 70 ? '#f85149' : competitiveThreat.score >= 50 ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${competitiveThreat.level || 'N/A'}
                    </p>
                </div>
            </div>
        </div>
        
        <!-- Revenue Benchmark vs Competitors -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-chart-bar mr-2" style="color: var(--youtube-red);"></i>
                1. Revenue Benchmark vs Competitors
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Channel Monthly Revenue</p>
                    <p class="text-3xl font-bold" style="color: var(--youtube-red);">$${formatNumber(revenueBenchmark.channel_monthly_revenue || 0)}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">vs Benchmark: $${formatNumber(revenueBenchmark.benchmark_monthly_revenue || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Performance</p>
                    <p class="text-3xl font-bold mb-2" style="color: ${revenueBenchmark.performance_percentage >= 120 ? '#3fb950' : revenueBenchmark.performance_percentage >= 80 ? 'var(--linkedin-blue)' : revenueBenchmark.performance_percentage >= 50 ? 'var(--warning-yellow)' : '#f85149'};">
                        ${revenueBenchmark.performance_percentage?.toFixed(1) || 0}%
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${revenueBenchmark.performance_level || 'N/A'}</p>
                </div>
            </div>
        </div>
        
        <!-- Competitive Revenue Gap Analysis -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-gap mr-2" style="color: var(--youtube-red);"></i>
                2. Competitive Revenue Gap Analysis
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Current Revenue</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(revenueGap.current_revenue || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Potential Revenue</p>
                    <p class="text-2xl font-bold" style="color: #3fb950;">$${formatNumber(revenueGap.potential_revenue || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Revenue Gap</p>
                    <p class="text-2xl font-bold mb-2" style="color: ${revenueGap.gap_percentage >= 40 ? '#f85149' : revenueGap.gap_percentage >= 20 ? 'var(--warning-yellow)' : '#3fb950'};">
                        $${formatNumber(revenueGap.revenue_gap || 0)}
                    </p>
                    <p class="text-sm font-semibold" style="color: var(--text-primary);">${revenueGap.gap_percentage?.toFixed(1) || 0}% (${revenueGap.gap_level || 'N/A'})</p>
                </div>
            </div>
        </div>
        
        <!-- Market Position Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-trophy mr-2" style="color: var(--youtube-red);"></i>
                3. Market Position Score
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Market Position</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${marketPosition.score >= 80 ? '#3fb950' : marketPosition.score >= 60 ? 'var(--linkedin-blue)' : marketPosition.score >= 40 ? 'var(--warning-yellow)' : '#f85149'};">
                        ${marketPosition.score?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${marketPosition.position || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Component Scores</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Subscriber Score:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${marketPosition.components?.subscriber_score?.toFixed(1) || 0}/100</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Revenue Score:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${marketPosition.components?.revenue_score?.toFixed(1) || 0}/100</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Engagement Score:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${marketPosition.components?.engagement_score?.toFixed(1) || 0}/100</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Upload Score:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${marketPosition.components?.upload_score?.toFixed(1) || 0}/100</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Niche Dominance Indicator -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-crown mr-2" style="color: var(--youtube-red);"></i>
                4. Niche Dominance Indicator
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Dominance Indicator</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${nicheDominance.indicator >= 80 ? '#3fb950' : nicheDominance.indicator >= 60 ? 'var(--linkedin-blue)' : nicheDominance.indicator >= 40 ? 'var(--warning-yellow)' : '#f85149'};">
                        ${nicheDominance.indicator?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${nicheDominance.level || 'N/A'}</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">Niche: ${nicheDominance.niche || 'Unknown'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Components</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Content Consistency:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${nicheDominance.components?.content_consistency?.toFixed(1) || 0}/100</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Performance Score:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${nicheDominance.components?.performance_score?.toFixed(1) || 0}/100</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Engagement Score:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${nicheDominance.components?.engagement_score?.toFixed(1) || 0}/100</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Strategic Advantage Index -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-chess-knight mr-2" style="color: var(--youtube-red);"></i>
                5. Strategic Advantage Index
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Advantage Index</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${strategicAdvantage.index >= 75 ? '#3fb950' : strategicAdvantage.index >= 55 ? 'var(--linkedin-blue)' : strategicAdvantage.index >= 35 ? 'var(--warning-yellow)' : '#f85149'};">
                        ${strategicAdvantage.index?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${strategicAdvantage.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Advantage Components</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Content Diversity:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${strategicAdvantage.components?.content_diversity?.toFixed(1) || 0}/100</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Engagement Quality:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${strategicAdvantage.components?.engagement_quality?.toFixed(1) || 0}/100</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Upload Consistency:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${strategicAdvantage.components?.upload_consistency?.toFixed(1) || 0}/100</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Revenue Efficiency:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${strategicAdvantage.components?.revenue_efficiency?.toFixed(1) || 0}/100</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Competitive Growth Comparison -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-chart-line mr-2" style="color: var(--youtube-red);"></i>
                6. Competitive Growth Comparison
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Growth Comparison</p>
                    <p class="text-3xl font-bold mb-2" style="color: ${growthComparison.performance_level === 'Excellent' ? '#3fb950' : growthComparison.performance_level === 'Good' ? 'var(--linkedin-blue)' : growthComparison.performance_level === 'Average' ? 'var(--warning-yellow)' : '#f85149'};">
                        ${growthComparison.comparison || 'N/A'}
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${growthComparison.performance_level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Growth Metrics</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Channel Growth:</span>
                            <span class="font-semibold" style="color: ${(growthComparison.channel_growth_rate || 0) > 0 ? '#3fb950' : '#f85149'};">
                                ${(growthComparison.channel_growth_rate || 0) > 0 ? '+' : ''}${growthComparison.channel_growth_rate?.toFixed(2) || 0}%
                            </span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Industry Average:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${growthComparison.industry_average_growth?.toFixed(1) || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Difference:</span>
                            <span class="font-semibold" style="color: ${(growthComparison.growth_difference || 0) > 0 ? '#3fb950' : '#f85149'};">
                                ${(growthComparison.growth_difference || 0) > 0 ? '+' : ''}${growthComparison.growth_difference?.toFixed(2) || 0}%
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Engagement Benchmark Comparison -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-heart mr-2" style="color: var(--youtube-red);"></i>
                7. Engagement Benchmark Comparison
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Channel Engagement</p>
                    <p class="text-3xl font-bold mb-2" style="color: var(--youtube-red);">${engagementBenchmark.channel_engagement_rate?.toFixed(2) || 0}%</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">vs Benchmark: ${engagementBenchmark.benchmark_engagement_rate?.toFixed(2) || 0}%</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Performance</p>
                    <p class="text-3xl font-bold mb-2" style="color: ${engagementBenchmark.performance_percentage >= 120 ? '#3fb950' : engagementBenchmark.performance_percentage >= 80 ? 'var(--linkedin-blue)' : engagementBenchmark.performance_percentage >= 50 ? 'var(--warning-yellow)' : '#f85149'};">
                        ${engagementBenchmark.performance_percentage?.toFixed(1) || 0}%
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${engagementBenchmark.performance_level || 'N/A'}</p>
                </div>
            </div>
        </div>
        
        <!-- Upload Strategy Comparison -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-calendar-check mr-2" style="color: var(--youtube-red);"></i>
                8. Upload Strategy Comparison
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Strategy Level</p>
                    <p class="text-3xl font-bold mb-2" style="color: ${uploadStrategy.strategy_level === 'Superior Strategy' ? '#3fb950' : uploadStrategy.strategy_level === 'Above Average Strategy' ? 'var(--linkedin-blue)' : uploadStrategy.strategy_level === 'Average Strategy' ? 'var(--warning-yellow)' : '#f85149'};">
                        ${uploadStrategy.strategy_level || 'N/A'}
                    </p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">Overall: ${uploadStrategy.overall_performance?.toFixed(1) || 0}%</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Strategy Metrics</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Uploads/Month:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${uploadStrategy.uploads_per_month?.toFixed(1) || 0} (Benchmark: ${uploadStrategy.benchmark_uploads_per_month || 0})</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Consistency Score:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${uploadStrategy.consistency_score?.toFixed(1) || 0}/100</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Upload Performance:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${uploadStrategy.upload_performance?.toFixed(1) || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Consistency Performance:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${uploadStrategy.consistency_performance?.toFixed(1) || 0}%</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Topic Overlap Analysis -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-project-diagram mr-2" style="color: var(--youtube-red);"></i>
                9. Topic Overlap Analysis
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Overlap Score</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${topicOverlap.overlap_score >= 60 ? '#f85149' : topicOverlap.overlap_score >= 40 ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${topicOverlap.overlap_score?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${topicOverlap.overlap_level || 'N/A'}</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">Primary Topic: ${topicOverlap.primary_topic || 'Unknown'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Topic Distribution</p>
                    <div class="space-y-2">
    `;
    
    const topicDist = topicOverlap.topic_distribution || {};
    for (const [topic, percentage] of Object.entries(topicDist)) {
        html += `
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">${topic.charAt(0).toUpperCase() + topic.slice(1)}:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${percentage.toFixed(1)}%</span>
                        </div>
        `;
    }
    
    html += `
                    </div>
                </div>
            </div>
            ${(topicOverlap.recommendations || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Recommendations:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${topicOverlap.recommendations.map(rec => `<li class="text-sm" style="color: var(--text-primary);">${rec}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Competitive Threat Level Score -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-exclamation-triangle mr-2" style="color: var(--youtube-red);"></i>
                10. Competitive Threat Level Score
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Threat Level</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${competitiveThreat.score >= 70 ? '#f85149' : competitiveThreat.score >= 50 ? 'var(--warning-yellow)' : '#3fb950'};">
                        ${competitiveThreat.score?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${competitiveThreat.level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Threat Components</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Position Threat:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${competitiveThreat.components?.position_threat?.toFixed(1) || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Overlap Threat:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${competitiveThreat.components?.overlap_threat?.toFixed(1) || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Growth Threat:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${competitiveThreat.components?.growth_threat?.toFixed(1) || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Engagement Threat:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${competitiveThreat.components?.engagement_threat?.toFixed(1) || 0}</span>
                        </div>
                    </div>
                </div>
            </div>
            ${(competitiveThreat.recommendations || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Recommendations:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${competitiveThreat.recommendations.map(rec => `<li class="text-sm" style="color: var(--text-primary);">${rec}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
    `;
    
    contentDiv.innerHTML = html;
}

// Load Advanced Modeling data
async function loadAdvancedModeling() {
    // Show loading
    const loadingDiv = document.getElementById('advancedModelingLoading');
    const contentDiv = document.getElementById('advancedModelingContent');
    
    if (loadingDiv) {
        loadingDiv.classList.remove('hidden');
    }
    if (contentDiv) {
        contentDiv.classList.add('hidden');
    }
    
    // Get job ID
    let jobId = currentJobId;
    if (!jobId) {
        const urlParams = new URLSearchParams(window.location.search);
        jobId = urlParams.get('job');
        if (jobId) {
            currentJobId = jobId;
        }
    }
    
    if (!jobId) {
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: var(--warning-yellow);"></i>
                <p class="text-lg" style="color: var(--text-primary);">No analysis job found</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">Please analyze a channel first</p>
            `;
        }
        return;
    }
    
    try {
        const response = await fetch(`${API_BASE}/analysis/${jobId}/advanced-modeling`);
        if (response.ok) {
            const data = await response.json();
            displayAdvancedModeling(data);
            
            if (loadingDiv) {
                loadingDiv.classList.add('hidden');
            }
            if (contentDiv) {
                contentDiv.classList.remove('hidden');
            }
        } else {
            let errorMessage = 'Failed to load advanced modeling';
            try {
                const errorData = await response.json();
                errorMessage = errorData.detail || errorMessage;
            } catch (e) {
                // Ignore JSON parse errors
            }
            
            console.error('Advanced modeling error:', response.status, errorMessage);
            if (loadingDiv) {
                loadingDiv.innerHTML = `
                    <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                    <p class="text-lg" style="color: var(--text-primary);">Error loading advanced modeling</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">${errorMessage}</p>
                `;
            }
        }
    } catch (error) {
        console.error('Could not load advanced modeling:', error);
        if (loadingDiv) {
            loadingDiv.innerHTML = `
                <i class="fas fa-exclamation-triangle text-3xl mb-4" style="color: #f85149;"></i>
                <p class="text-lg" style="color: var(--text-primary);">Error loading advanced modeling</p>
                <p class="text-sm mt-2" style="color: var(--text-muted);">${error.message}</p>
            `;
        }
    }
}

// Display Advanced Modeling
function displayAdvancedModeling(data) {
    const contentDiv = document.getElementById('advancedModelingContent');
    if (!contentDiv) return;
    
    const multiFactor = data.multi_factor_revenue_modeling || {};
    const rpmAssumptions = data.rpm_assumption_customizer || {};
    const monetizationRate = data.monetization_rate_estimator || {};
    const dynamicRPM = data.dynamic_rpm_adjustment || {};
    const explainability = data.model_explainability_panel || {};
    const transparency = data.transparency_dashboard || {};
    const confidence = data.data_confidence_indicator || {};
    const accuracy = data.predictive_accuracy_tracker || {};
    const historicalRPM = data.historical_rpm_trend_database || {};
    const enterpriseValue = data.enterprise_value_estimator || {};
    
    let html = `
        <!-- Summary Section -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-info-circle mr-2" style="color: var(--youtube-red);"></i>
                Advanced Modeling & Transparency Summary
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Data Confidence</p>
                    <p class="text-2xl font-bold" style="color: ${confidence.confidence_score >= 80 ? '#3fb950' : confidence.confidence_score >= 60 ? 'var(--linkedin-blue)' : '#f85149'};">
                        ${confidence.confidence_score?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${confidence.confidence_level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Predictive Accuracy</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">${typeof accuracy.accuracy === 'number' ? accuracy.accuracy.toFixed(1) : 'N/A'}%</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">${accuracy.accuracy_level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Enterprise Value</p>
                    <p class="text-2xl font-bold" style="color: var(--youtube-red);">$${formatNumber(enterpriseValue.enterprise_value || 0)}</p>
                </div>
            </div>
        </div>
        
        <!-- Multi-Factor Revenue Modeling Engine -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-chart-line mr-2" style="color: var(--youtube-red);"></i>
                1. Multi-Factor Revenue Modeling Engine
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Total Revenue (Adjusted)</p>
                    <p class="text-3xl font-bold" style="color: var(--youtube-red);">$${formatNumber(multiFactor.total_revenue || 0)}</p>
                    <p class="text-xs mt-1" style="color: var(--text-muted);">Base: $${formatNumber(multiFactor.base_revenue || 0)}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Adjustment</p>
                    <p class="text-3xl font-bold mb-2" style="color: ${(multiFactor.adjustment_percentage || 0) > 0 ? '#3fb950' : '#f85149'};">
                        ${(multiFactor.adjustment_percentage || 0) > 0 ? '+' : ''}${multiFactor.adjustment_percentage?.toFixed(1) || 0}%
                    </p>
                    <p class="text-sm" style="color: var(--text-muted);">Avg per video: $${formatNumber(multiFactor.average_revenue_per_video || 0)}</p>
                </div>
            </div>
            ${multiFactor.factor_weights ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-3" style="color: var(--text-secondary);">Factor Weights:</p>
                <div class="grid grid-cols-2 md:grid-cols-3 gap-2">
                    ${Object.entries(multiFactor.factor_weights || {}).map(([factor, weight]) => `
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">${factor.charAt(0).toUpperCase() + factor.slice(1).replace('_', ' ')}:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${(weight * 100).toFixed(0)}%</span>
                        </div>
                    `).join('')}
                </div>
            </div>
            ` : ''}
        </div>
        
        <!-- RPM Assumption Customizer -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-sliders-h mr-2" style="color: var(--youtube-red);"></i>
                2. RPM Assumption Customizer
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Base Assumptions</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Long-Form RPM:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">$${rpmAssumptions.assumptions?.long_form_rpm || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Shorts RPM:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">$${rpmAssumptions.assumptions?.shorts_rpm || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Monetization Rate:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${rpmAssumptions.assumptions?.monetization_rate || 0}%</span>
                        </div>
                    </div>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Implied RPMs</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Long-Form:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">$${rpmAssumptions.assumptions?.implied_long_form_rpm || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Shorts:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">$${rpmAssumptions.assumptions?.implied_shorts_rpm || 0}</span>
                        </div>
                    </div>
                </div>
            </div>
            ${(rpmAssumptions.notes || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Notes:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${rpmAssumptions.notes.map(note => `<li class="text-sm" style="color: var(--text-primary);">${note}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Monetization Rate Estimator -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-percentage mr-2" style="color: var(--youtube-red);"></i>
                3. Monetization Rate Estimator
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Estimated Rate</p>
                    <p class="text-4xl font-bold mb-2" style="color: var(--youtube-red);">${monetizationRate.estimated_rate?.toFixed(1) || 0}%</p>
                    <p class="text-sm" style="color: var(--text-muted);">Base: ${monetizationRate.base_rate?.toFixed(1) || 0}%</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Rate Range</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Min:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${monetizationRate.rate_range?.min || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Max:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${monetizationRate.rate_range?.max || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Typical:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${monetizationRate.rate_range?.typical || 0}%</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Confidence:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${monetizationRate.confidence || 'N/A'}</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Dynamic RPM Adjustment Engine -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-cogs mr-2" style="color: var(--youtube-red);"></i>
                4. Dynamic RPM Adjustment Engine
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">RPM Adjustments</p>
                    <div class="space-y-2">
                        ${dynamicRPM.adjustments ? Object.entries(dynamicRPM.adjustments).map(([factor, data]) => `
                            <div class="flex justify-between">
                                <span style="color: var(--text-muted);">${factor.charAt(0).toUpperCase() + factor.slice(1).replace('_', ' ')}:</span>
                                <span class="font-semibold" style="color: ${(data.impact || 0) > 0 ? '#3fb950' : '#f85149'};">
                                    ${(data.impact || 0) > 0 ? '+' : ''}${data.impact?.toFixed(1) || 0}% (${data.multiplier?.toFixed(2) || 1.0}x)
                                </span>
                            </div>
                        `).join('') : '<p style="color: var(--text-muted);">No adjustments available</p>'}
                    </div>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Adjusted RPMs</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Long-Form:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">$${dynamicRPM.adjusted_rpm?.long_form || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Shorts:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">$${dynamicRPM.adjusted_rpm?.shorts || 0}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Overall Adjustment:</span>
                            <span class="font-semibold" style="color: ${(dynamicRPM.adjustment_percentage || 0) > 0 ? '#3fb950' : '#f85149'};">
                                ${(dynamicRPM.adjustment_percentage || 0) > 0 ? '+' : ''}${dynamicRPM.adjustment_percentage?.toFixed(1) || 0}%
                            </span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
        
        <!-- Model Explainability Panel -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-lightbulb mr-2" style="color: var(--youtube-red);"></i>
                5. Model Explainability Panel
            </h2>
            ${explainability.components ? explainability.components.map(component => `
                <div class="mb-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <h3 class="text-lg font-semibold mb-3" style="color: var(--text-primary);">${component.component || 'Component'}</h3>
                    ${component.formula ? `<p class="text-sm mb-2" style="color: var(--text-muted); font-mono">${component.formula}</p>` : ''}
                    ${component.breakdown ? `
                        <div class="grid grid-cols-2 md:grid-cols-3 gap-2 mt-2">
                            ${Object.entries(component.breakdown).map(([key, value]) => `
                                <div class="flex justify-between">
                                    <span style="color: var(--text-muted);">${key.replace('_', ' ')}:</span>
                                    <span class="font-semibold" style="color: var(--text-primary);">${typeof value === 'number' ? formatNumber(value) : value}</span>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                    ${component.factors ? `
                        <div class="mt-3 space-y-1">
                            ${component.factors.map(factor => `
                                <div class="flex justify-between text-sm">
                                    <span style="color: var(--text-muted);">${factor.name}:</span>
                                    <span style="color: var(--text-primary);">${factor.weight} - ${factor.impact}</span>
                                </div>
                            `).join('')}
                        </div>
                    ` : ''}
                    ${component.assumptions ? `
                        <ul class="list-disc list-inside space-y-1 mt-3">
                            ${component.assumptions.map(assumption => `<li class="text-sm" style="color: var(--text-primary);">${assumption}</li>`).join('')}
                        </ul>
                    ` : ''}
                </div>
            `).join('') : '<p style="color: var(--text-muted);">No explainability data available</p>'}
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Transparency Score: ${explainability.transparency_score || 0}/100</p>
                <p class="text-sm" style="color: var(--text-muted);">Clarity Level: ${explainability.clarity_level || 'N/A'}</p>
            </div>
        </div>
        
        <!-- Revenue Assumption Transparency Dashboard -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-chart-pie mr-2" style="color: var(--youtube-red);"></i>
                6. Revenue Assumption Transparency Dashboard
            </h2>
            ${transparency.scenarios ? `
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                ${Object.entries(transparency.scenarios).map(([scenario, data]) => `
                    <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                        <h3 class="text-lg font-semibold mb-3" style="color: var(--text-primary);">${scenario.charAt(0).toUpperCase() + scenario.slice(1)}</h3>
                        <div class="space-y-2">
                            <div class="flex justify-between">
                                <span style="color: var(--text-muted);">Long-Form RPM:</span>
                                <span class="font-semibold" style="color: var(--text-primary);">$${data.rpm_long_form || 0}</span>
                            </div>
                            <div class="flex justify-between">
                                <span style="color: var(--text-muted);">Shorts RPM:</span>
                                <span class="font-semibold" style="color: var(--text-primary);">$${data.rpm_shorts || 0}</span>
                            </div>
                            <div class="flex justify-between">
                                <span style="color: var(--text-muted);">Monetization:</span>
                                <span class="font-semibold" style="color: var(--text-primary);">${data.monetization_rate || 0}%</span>
                            </div>
                            <div class="flex justify-between mt-3 pt-3" style="border-top: 1px solid var(--dark-border);">
                                <span style="color: var(--text-secondary); font-semibold">Revenue:</span>
                                <span class="font-bold text-lg" style="color: var(--youtube-red);">$${formatNumber(data.revenue || 0)}</span>
                            </div>
                        </div>
                    </div>
                `).join('')}
            </div>
            ` : ''}
            ${transparency.assumptions ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Data Sources:</p>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-2">
                    ${Object.entries(transparency.assumptions).map(([key, value]) => `
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">${key.replace('_', ' ')}:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${value}</span>
                        </div>
                    `).join('')}
                </div>
            </div>
            ` : ''}
            ${(transparency.disclaimers || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Disclaimers:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${transparency.disclaimers.map(disclaimer => `<li class="text-sm" style="color: var(--text-primary);">${disclaimer}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Data Confidence Indicator -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-check-circle mr-2" style="color: var(--youtube-red);"></i>
                7. Data Confidence Indicator
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Overall Confidence</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${confidence.confidence_score >= 80 ? '#3fb950' : confidence.confidence_score >= 60 ? 'var(--linkedin-blue)' : '#f85149'};">
                        ${confidence.confidence_score?.toFixed(1) || 0}/100
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${confidence.confidence_level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Confidence Factors</p>
                    <div class="space-y-2">
                        ${confidence.factors ? Object.entries(confidence.factors).map(([factor, data]) => `
                            <div class="flex justify-between">
                                <span style="color: var(--text-muted);">${factor.replace('_', ' ')}:</span>
                                <span class="font-semibold" style="color: var(--text-primary);">${data.score?.toFixed(1) || 0}/100 (${data.level || 'N/A'})</span>
                            </div>
                        `).join('') : '<p style="color: var(--text-muted);">No factors available</p>'}
                    </div>
                </div>
            </div>
            ${confidence.interpretation ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm" style="color: var(--text-primary);">${confidence.interpretation}</p>
            </div>
            ` : ''}
        </div>
        
        <!-- Predictive Accuracy Tracker -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-bullseye mr-2" style="color: var(--youtube-red);"></i>
                8. Predictive Accuracy Tracker
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Accuracy</p>
                    <p class="text-4xl font-bold mb-2" style="color: ${typeof accuracy.accuracy === 'number' && accuracy.accuracy >= 80 ? '#3fb950' : typeof accuracy.accuracy === 'number' && accuracy.accuracy >= 70 ? 'var(--linkedin-blue)' : '#f85149'};">
                        ${typeof accuracy.accuracy === 'number' ? accuracy.accuracy.toFixed(1) : accuracy.accuracy || 'N/A'}%
                    </p>
                    <p class="text-lg font-semibold" style="color: var(--text-primary);">${accuracy.accuracy_level || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Validation Details</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Method:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${accuracy.method || 'N/A'}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Training Set:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${accuracy.training_set_size || 0} videos</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Validation Set:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${accuracy.validation_set_size || 0} videos</span>
                        </div>
                    </div>
                </div>
            </div>
            ${(accuracy.notes || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Notes:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${accuracy.notes.map(note => `<li class="text-sm" style="color: var(--text-primary);">${note}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Historical RPM Trend Database -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-history mr-2" style="color: var(--youtube-red);"></i>
                9. Historical RPM Trend Database
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Long-Form RPM Trend</p>
                    <div class="space-y-2">
                        ${historicalRPM.long_form_trend ? Object.entries(historicalRPM.long_form_trend).filter(([key]) => !['trend', 'change_2020_2025'].includes(key)).map(([year, value]) => `
                            <div class="flex justify-between">
                                <span style="color: var(--text-muted);">${year}:</span>
                                <span class="font-semibold" style="color: var(--text-primary);">$${value}</span>
                            </div>
                        `).join('') : ''}
                        ${historicalRPM.long_form_trend ? `
                            <div class="mt-3 pt-3" style="border-top: 1px solid var(--dark-border);">
                                <div class="flex justify-between">
                                    <span style="color: var(--text-muted);">Trend:</span>
                                    <span class="font-semibold" style="color: var(--text-primary);">${historicalRPM.long_form_trend.trend || 'N/A'}</span>
                                </div>
                                <div class="flex justify-between">
                                    <span style="color: var(--text-muted);">Change (2020-2025):</span>
                                    <span class="font-semibold" style="color: var(--text-primary);">${historicalRPM.long_form_trend.change_2020_2025 || 0}%</span>
                                </div>
                            </div>
                        ` : ''}
                    </div>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Shorts RPM Trend</p>
                    <div class="space-y-2">
                        ${historicalRPM.shorts_trend ? Object.entries(historicalRPM.shorts_trend).filter(([key]) => !['trend', 'change_2020_2025'].includes(key)).map(([year, value]) => `
                            <div class="flex justify-between">
                                <span style="color: var(--text-muted);">${year}:</span>
                                <span class="font-semibold" style="color: var(--text-primary);">$${value}</span>
                            </div>
                        `).join('') : ''}
                        ${historicalRPM.shorts_trend ? `
                            <div class="mt-3 pt-3" style="border-top: 1px solid var(--dark-border);">
                                <div class="flex justify-between">
                                    <span style="color: var(--text-muted);">Trend:</span>
                                    <span class="font-semibold" style="color: var(--text-primary);">${historicalRPM.shorts_trend.trend || 'N/A'}</span>
                                </div>
                                <div class="flex justify-between">
                                    <span style="color: var(--text-muted);">Change (2020-2025):</span>
                                    <span class="font-semibold" style="color: var(--text-primary);">${historicalRPM.shorts_trend.change_2020_2025 || 0}%</span>
                                </div>
                            </div>
                        ` : ''}
                    </div>
                </div>
            </div>
            ${(historicalRPM.insights || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Insights:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${historicalRPM.insights.map(insight => `<li class="text-sm" style="color: var(--text-primary);">${insight}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
        
        <!-- Enterprise Value Estimator -->
        <div class="linkedin-card p-6 mb-6 fade-in">
            <h2 class="text-2xl font-bold mb-6" style="color: var(--text-primary);">
                <i class="fas fa-building mr-2" style="color: var(--youtube-red);"></i>
                10. Enterprise Value Estimator (Modeled)
            </h2>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-2" style="color: var(--text-secondary);">Enterprise Value</p>
                    <p class="text-4xl font-bold mb-2" style="color: var(--youtube-red);">$${formatNumber(enterpriseValue.enterprise_value || 0)}</p>
                    <p class="text-sm mt-2" style="color: var(--text-muted);">Method: ${enterpriseValue.valuation_method || 'N/A'}</p>
                </div>
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                    <p class="text-sm mb-3 font-semibold" style="color: var(--text-secondary);">Valuation Details</p>
                    <div class="space-y-2">
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Annual Revenue:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">$${formatNumber(enterpriseValue.annual_revenue_estimate || 0)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Valuation Multiple:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${enterpriseValue.valuation_multiple || 0}x</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Subscriber-Based Value:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">$${formatNumber(enterpriseValue.subscriber_based_value || 0)}</span>
                        </div>
                        <div class="flex justify-between">
                            <span style="color: var(--text-muted);">Subscribers:</span>
                            <span class="font-semibold" style="color: var(--text-primary);">${formatNumber(enterpriseValue.subscriber_count || 0)}</span>
                        </div>
                    </div>
                </div>
            </div>
            ${(enterpriseValue.disclaimers || []).length > 0 ? `
            <div class="mt-4 p-4 rounded-lg" style="background-color: var(--dark-surface); border: 1px solid var(--dark-border);">
                <p class="text-sm font-semibold mb-2" style="color: var(--text-secondary);">Disclaimers:</p>
                <ul class="list-disc list-inside space-y-1">
                    ${enterpriseValue.disclaimers.map(disclaimer => `<li class="text-sm" style="color: var(--text-primary);">${disclaimer}</li>`).join('')}
                </ul>
            </div>
            ` : ''}
        </div>
    `;
    
    contentDiv.innerHTML = html;
}
