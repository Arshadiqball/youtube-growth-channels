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
        <div class="linkedin-card p-6 mb-6" style="background: linear-gradient(135deg, rgba(10, 102, 194, 0.1) 0%, rgba(10, 102, 194, 0.05) 100%); border: 1px solid rgba(10, 102, 194, 0.2);">
            <div class="flex items-center mb-6">
                <div class="flex items-center justify-center w-12 h-12 rounded-full mr-4" style="background: linear-gradient(135deg, rgba(10, 102, 194, 0.2) 0%, rgba(10, 102, 194, 0.1) 100%);">
                    <i class="fas fa-list-check text-xl" style="color: var(--linkedin-blue);"></i>
                </div>
                <div>
                    <h4 class="text-2xl font-bold mb-1" style="color: var(--text-primary);">
                        Step-by-Step Playbook
                    </h4>
                    <p class="text-sm" style="color: var(--text-secondary);">Follow these steps to optimize your channel strategy</p>
                </div>
            </div>
            <div class="space-y-4">
                ${playbook.length > 0 
                    ? (() => {
                        let stepNumber = 0;
                        let lastWasMainStep = false;
                        return playbook.map((step, index) => {
                            // Skip empty strings
                            if (!step || step.trim() === '') {
                                return '';
                            }
                            
                            const trimmedStep = step.trim();
                            
                            // Detect step type for icon
                            const stepText = trimmedStep.toLowerCase();
                            let icon = 'fa-circle-check';
                            let iconColor = 'var(--linkedin-blue)';
                            
                            if (stepText.includes('content') || stepText.includes('video')) {
                                icon = 'fa-video';
                                iconColor = 'var(--accent-blue)';
                            } else if (stepText.includes('title') || stepText.includes('seo')) {
                                icon = 'fa-heading';
                                iconColor = 'var(--success-green)';
                            } else if (stepText.includes('thumbnail') || stepText.includes('image')) {
                                icon = 'fa-image';
                                iconColor = 'var(--warning-yellow)';
                            } else if (stepText.includes('schedule') || stepText.includes('time') || stepText.includes('upload')) {
                                icon = 'fa-calendar-alt';
                                iconColor = 'var(--linkedin-blue)';
                            } else if (stepText.includes('engage') || stepText.includes('comment') || stepText.includes('like')) {
                                icon = 'fa-heart';
                                iconColor = '#f85149';
                            } else if (stepText.includes('analyze') || stepText.includes('track') || stepText.includes('monitor')) {
                                icon = 'fa-chart-line';
                                iconColor = 'var(--success-green)';
                            } else if (stepText.includes('focus') || stepText.includes('cluster') || stepText.includes('topic')) {
                                icon = 'fa-tags';
                                iconColor = 'var(--accent-blue)';
                            }
                            
                            // Check if it's a main step (starts with number like "1. Upload Schedule:")
                            const mainStepMatch = trimmedStep.match(/^(\d+)\.\s*(.+)/);
                            const isSubStep = step.startsWith('   -') || step.startsWith('  -');
                            
                            if (mainStepMatch) {
                                stepNumber = parseInt(mainStepMatch[1]);
                                lastWasMainStep = true;
                                const stepTitle = mainStepMatch[2];
                                
                                return `
                                    <div class="relative pl-12 pb-4" style="border-left: 3px solid rgba(10, 102, 194, 0.3);">
                                        <div class="absolute left-0 top-0 flex items-center justify-center w-10 h-10 rounded-full font-bold text-base transition-all duration-300 hover:scale-110" 
                                             style="background: linear-gradient(135deg, ${iconColor} 0%, ${iconColor}dd 100%); color: white; transform: translateX(-50%); box-shadow: 0 4px 12px rgba(10, 102, 194, 0.3);">
                                            ${stepNumber}
                                        </div>
                                        <div class="rounded-lg p-5 shadow-sm hover:shadow-lg transition-all duration-300" 
                                             style="background: rgba(22, 27, 34, 0.6); border: 1px solid rgba(10, 102, 194, 0.3);">
                                            <div class="flex items-start">
                                                <div class="flex items-center justify-center w-10 h-10 rounded-lg mr-4 flex-shrink-0" style="background: rgba(10, 102, 194, 0.1);">
                                                    <i class="fas ${icon} text-lg" style="color: ${iconColor};"></i>
                                                </div>
                                                <div class="flex-1">
                                                    <p class="font-bold leading-relaxed mb-0" style="color: var(--text-primary); font-size: 16px;">${escapeHtml(stepTitle)}</p>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                `;
                            } else if (isSubStep) {
                                lastWasMainStep = false;
                                const subStepText = trimmedStep.replace(/^[-•]\s*/, '');
                                
                                return `
                                    <div class="relative pl-12 pb-2">
                                        <div class="flex items-start ml-6">
                                            <div class="flex items-center justify-center w-5 h-5 rounded-full mr-3 mt-0.5 flex-shrink-0" style="background: rgba(10, 102, 194, 0.2);">
                                                <i class="fas fa-check text-xs" style="color: var(--linkedin-blue);"></i>
                                            </div>
                                            <p class="flex-1 leading-relaxed" style="color: var(--text-secondary); font-size: 14px;">${escapeHtml(subStepText)}</p>
                                        </div>
                                    </div>
                                `;
                            } else {
                                // Regular text line
                                return `
                                    <div class="relative pl-12 pb-2">
                                        <div class="flex items-start ml-6">
                                            <div class="w-1.5 h-1.5 rounded-full mr-3 mt-2 flex-shrink-0" style="background: ${iconColor};"></div>
                                            <p class="flex-1 leading-relaxed" style="color: var(--text-secondary); font-size: 14px;">${escapeHtml(trimmedStep)}</p>
                                        </div>
                                    </div>
                                `;
                            }
                        }).filter(html => html !== '').join('');
                    })()
                    : '<div class="text-center py-8"><p style="color: var(--text-muted);"><i class="fas fa-inbox mr-2"></i>No playbook available</p></div>'
                }
            </div>
        </div>
        
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div class="linkedin-card p-6">
                <h4 class="font-bold mb-3" style="color: var(--text-primary);">
                    <i class="fas fa-calendar mr-2" style="color: var(--linkedin-blue);"></i>Upload Schedule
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
                <i class="fas fa-clock mr-2" style="color: var(--linkedin-blue);"></i>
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
                ? `rgba(10, 102, 194, ${0.6 + intensity * 0.4})` 
                : intensity > 0.3 
                    ? `rgba(10, 102, 194, ${0.3 + intensity * 0.3})`
                    : `rgba(10, 102, 194, ${intensity * 0.2})`;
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
                backgroundColor: 'rgba(10, 102, 194, 0.6)',
                borderColor: 'rgba(10, 102, 194, 1)',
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
            <p class="metric-value" style="color: var(--linkedin-blue);">${(engagement.avg_comment_rate * 100).toFixed(2)}%</p>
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
                    'rgba(10, 102, 194, 0.6)',
                    'rgba(210, 153, 34, 0.6)',
                    'rgba(88, 166, 255, 0.6)'
                ],
                borderColor: [
                    '#f85149',
                    '#0a66c2',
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
                    backgroundColor: 'rgba(10, 102, 194, 0.6)',
                    borderColor: '#0a66c2',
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
                            <span class="font-semibold" style="color: var(--linkedin-blue);">${count}</span>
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
        selectedButton.style.borderBottomColor = 'var(--linkedin-blue)';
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
                                     style="background-color: ${idx === 0 ? 'rgba(210, 153, 34, 0.2)' : 'rgba(10, 102, 194, 0.2)'}; 
                                            color: ${idx === 0 ? 'var(--warning-yellow)' : 'var(--linkedin-blue)'};">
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
                    <p class="text-2xl font-bold" style="color: var(--linkedin-blue);">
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
                    'rgba(10, 102, 194, 0.8)',
                    'rgba(48, 54, 61, 0.3)'
                ],
                borderColor: [
                    '#0a66c2',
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
                        ? 'rgba(10, 102, 194, 0.8)' 
                        : 'rgba(10, 102, 194, 0.4)'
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
                    <i class="fas fa-calendar-check mr-2" style="color: var(--linkedin-blue);"></i>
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
                <i class="fas fa-info-circle text-3xl mb-4" style="color: var(--linkedin-blue);"></i>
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
                                    <span style="color: var(--linkedin-blue);">${uploadHour}</span>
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
                               style="color: var(--linkedin-blue);">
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
                <i class="fas fa-chart-bar mr-2" style="color: var(--linkedin-blue);"></i>
                SEO Patterns from Your Top 30 Videos
            </h3>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div class="p-4 rounded-lg" style="background-color: var(--dark-surface-hover);">
                    <p class="text-xs mb-1" style="color: var(--text-secondary);">Avg Title Length</p>
                    <p class="text-xl font-bold" style="color: var(--linkedin-blue);">${patterns.avg_title_length.toFixed(0)} chars</p>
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
                    <i class="fas fa-arrow-right mr-2 mt-1" style="color: var(--linkedin-blue);"></i>
                    ${escapeHtml(s)}
                </p>`
            ).join('') || '<p class="text-sm" style="color: var(--text-muted);">No suggestions</p>';
        }
        
        const descSuggestions = document.getElementById('descriptionSuggestions');
        if (descSuggestions) {
            descSuggestions.innerHTML = result.improvements.description?.map(s => 
                `<p class="text-sm flex items-start" style="color: var(--text-secondary);">
                    <i class="fas fa-arrow-right mr-2 mt-1" style="color: var(--linkedin-blue);"></i>
                    ${escapeHtml(s)}
                </p>`
            ).join('') || '<p class="text-sm" style="color: var(--text-muted);">No suggestions</p>';
        }
        
        const tagSuggestions = document.getElementById('tagSuggestions');
        if (tagSuggestions) {
            tagSuggestions.innerHTML = result.improvements.tags?.map(s => 
                `<p class="text-sm flex items-start" style="color: var(--text-secondary);">
                    <i class="fas fa-arrow-right mr-2 mt-1" style="color: var(--linkedin-blue);"></i>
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
    
    const winnerColor = result.winner === 'A' ? 'var(--success-green)' : 'var(--linkedin-blue)';
    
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
        <div class="mt-6 p-4 rounded-lg" style="background-color: rgba(10, 102, 194, 0.1); border: 1px solid var(--linkedin-blue);">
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
                    <p class="text-sm font-semibold" style="color: var(--linkedin-blue);">${kw.count}x</p>
                    <p class="text-xs" style="color: var(--text-muted);">${(kw.frequency * 100).toFixed(1)}%</p>
                </div>
            </div>
        `).join('');
        
        container.innerHTML = `
            <div class="linkedin-card p-6">
                <h4 class="font-semibold mb-4" style="color: var(--text-primary);">
                    <i class="fas fa-list-ol mr-2" style="color: var(--linkedin-blue);"></i>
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
                <i class="fas fa-list-ol mr-2" style="color: var(--linkedin-blue);"></i>
                Top Keywords by Frequency
            </h4>
            <div class="flex flex-wrap gap-2 mb-6">
                ${keywords.slice(0, 30).map((keyword, idx) => {
                    const intensity = idx < 10 ? 'high' : idx < 20 ? 'medium' : 'low';
                    const color = intensity === 'high' 
                        ? 'var(--linkedin-blue)' 
                        : intensity === 'medium' 
                            ? 'var(--accent-blue)' 
                            : 'var(--text-secondary)';
                    return `<span class="badge" style="background-color: rgba(10, 102, 194, ${1 - idx * 0.03}); border-color: ${color}; color: ${color}; font-weight: ${intensity === 'high' ? '600' : '400'};">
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
                                <span class="badge" style="background-color: rgba(10, 102, 194, 0.2); border-color: ${difficultyColor}; color: ${difficultyColor};">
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
                        <span class="font-bold" style="color: var(--linkedin-blue);">#${idx + 1}</span> ${escapeHtml(word)}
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
                    <span class="badge" style="background-color: rgba(10, 102, 194, 0.2); color: var(--accent-blue);">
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
                <p class="text-xl font-bold" style="color: var(--linkedin-blue);">${avgTitleLength.toFixed(0)}</p>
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
                <p class="text-2xl font-bold" style="color: var(--linkedin-blue);">${formatNumber(summary.avg_views || 0)}</p>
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
                       style="color: var(--linkedin-blue); max-width: 300px; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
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
                       style="background-color: var(--linkedin-blue); color: white; display: inline-block;">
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
                <p class="text-2xl font-bold" style="color: var(--linkedin-blue);">${consistency.toFixed(1)}%</p>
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
                    <span class="text-sm" style="color: var(--linkedin-blue);">${day.count} videos</span>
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
                    const bgColor = intensity > 0.7 ? 'rgba(10, 102, 194, 0.8)' : 
                                   intensity > 0.4 ? 'rgba(10, 102, 194, 0.5)' : 
                                   intensity > 0 ? 'rgba(10, 102, 194, 0.2)' : 'transparent';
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
        const typeBgColor = video.is_short ? 'rgba(255, 0, 0, 0.2)' : 'rgba(10, 102, 194, 0.2)';
        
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
                       style="color: var(--linkedin-blue); max-width: 300px; display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap;"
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
                       style="background-color: var(--linkedin-blue); color: white; display: inline-block;">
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
            <div class="p-4 rounded-lg mb-4" style="background-color: var(--dark-surface-hover); border-left: 4px solid var(--linkedin-blue);">
                <h4 class="font-semibold mb-3 flex items-center" style="color: var(--text-primary);">
                    <i class="fas fa-star mr-2" style="color: var(--linkedin-blue);"></i>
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
                                                  style="background-color: var(--linkedin-blue); color: white;">${idx + 1}</span>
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
                                                  style="background-color: var(--linkedin-blue); color: white;">${idx + 1}</span>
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
            <div class="p-4 rounded-lg mb-4" style="background-color: var(--dark-surface-hover); border-left: 4px solid var(--linkedin-blue);">
                <h4 class="font-semibold mb-3 flex items-center" style="color: var(--text-primary);">
                    <i class="fas fa-film mr-2" style="color: var(--linkedin-blue);"></i>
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
                                                  style="background-color: var(--linkedin-blue); color: white;">${idx + 1}</span>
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
                                                  style="background-color: var(--linkedin-blue); color: white;">${idx + 1}</span>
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
            <div class="p-4 rounded-lg mt-4" style="background: linear-gradient(135deg, rgba(10, 102, 194, 0.15) 0%, rgba(10, 102, 194, 0.05) 100%); border: 2px solid var(--linkedin-blue);">
                <h4 class="font-semibold mb-2 flex items-center" style="color: var(--text-primary);">
                    <i class="fas fa-calendar-check mr-2" style="color: var(--linkedin-blue);"></i>
                    Recommended Upload Schedule for Next Months
                </h4>
                <p class="text-sm mb-3" style="color: var(--text-secondary);">
                    For maximum views, schedule your uploads on <strong style="color: var(--text-primary);">${topDay.day}s at ${topTime.time} PKT</strong>.
                    This combination has shown the best average performance for your channel.
                </p>
                <div class="flex flex-wrap gap-2">
                    ${bestDays.slice(0, 3).map(day => `
                        <span class="px-3 py-1 rounded text-sm font-semibold" 
                              style="background-color: var(--linkedin-blue); color: white;">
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
