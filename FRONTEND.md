# Frontend Documentation

## Overview

The frontend is a modern, responsive web application built with:
- **HTML5/CSS3** - Structure and styling
- **Tailwind CSS** - Utility-first CSS framework (via CDN)
- **Vanilla JavaScript** - No framework dependencies
- **Chart.js** - Data visualization
- **Font Awesome** - Icons

## Features

### 1. Channel Analysis Form
- Input field for YouTube channel URL
- Supports multiple URL formats:
  - `https://youtube.com/@channelname`
  - `https://youtube.com/channel/UCxxxxx`
  - `https://youtube.com/c/channelname`
  - `https://youtube.com/user/channelname`

### 2. Real-time Status Updates
- Loading states with progress indicators
- Polling every 3 seconds for job status
- Clear error messages

### 3. Comprehensive Results Display

#### Channel Information
- Channel name
- Number of videos analyzed
- Analysis date

#### Strategy Blueprint
- Step-by-step playbook
- Upload schedule recommendations
- Title formula
- Thumbnail guidelines
- Engagement tactics

#### Upload Timing Intelligence
- Best upload days (visual badges)
- Best upload hours (visual badges)
- Interactive heatmap visualization

#### Publishing Frequency
- Average uploads per week
- Consistency score

#### Topic Clusters
- Top 5 performing topic clusters
- Keywords for each cluster
- Average views and engagement rates
- Bar chart visualization

#### Engagement Analysis
- Like rate
- Comment rate
- Question usage frequency
- CTA phrase frequency
- Doughnut chart visualization

#### Shorts vs Long-form Comparison
- View efficiency comparison
- Average views comparison
- Engagement rate comparison
- Bar chart visualization

#### Metadata Analysis
- Top keywords (visual tags)
- Hook styles usage
- Title patterns

#### Thumbnail Analysis
- Dominant colors (color swatches)
- Face presence rate

#### Ranking Signals
- Top performer patterns
- Common words in successful videos
- Average title length

## File Structure

```
app/static/
├── index.html    # Main HTML file
└── app.js        # JavaScript application logic
```

## API Integration

The frontend communicates with the FastAPI backend via REST API:

### Endpoints Used

1. **POST /api/v1/analyze-channel**
   - Submits channel URL for analysis
   - Returns job ID

2. **GET /api/v1/analysis/{job_id}**
   - Checks analysis job status
   - Returns: pending, processing, completed, or failed

3. **GET /api/v1/analysis/{job_id}/result**
   - Retrieves complete analysis results
   - Only available when status is "completed"

## Usage

### Starting the Application

1. Start the backend:
   ```bash
   ./run_manual.sh
   ```

2. Open browser:
   ```
   http://localhost:8000
   ```

3. Enter a YouTube channel URL and click "Analyze"

### Development

The frontend files are served as static files by FastAPI. To modify:

1. Edit `app/static/index.html` for HTML/structure
2. Edit `app/static/app.js` for JavaScript logic
3. Refresh browser to see changes (no build step required)

## Customization

### Styling
- Uses Tailwind CSS via CDN
- Custom CSS in `<style>` tag in `index.html`
- Color scheme: Purple/Blue gradient theme

### Charts
- Chart.js via CDN
- All charts are responsive
- Customizable in `app.js` chart creation functions

### Adding New Visualizations

1. Add HTML container in `index.html`
2. Add display function in `app.js`
3. Call function in `displayResults()`

Example:
```javascript
// In displayResults()
displayNewFeature(results.new_feature);

// New function
function displayNewFeature(data) {
    const container = document.getElementById('newFeature');
    container.innerHTML = `...`;
}
```

## Browser Support

- Chrome/Edge (latest)
- Firefox (latest)
- Safari (latest)
- Mobile browsers (responsive design)

## Performance

- No build step required
- CDN resources (fast loading)
- Lazy rendering (only shows results when ready)
- Efficient polling (3-second intervals)

## Future Enhancements

Potential improvements:
- Export results as PDF
- Share analysis via URL
- Save favorite channels
- Comparison between channels
- Historical tracking
- Dark mode toggle

