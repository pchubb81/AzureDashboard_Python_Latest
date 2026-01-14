# Quick Start Guide - Python + Streamlit Version

Get your interactive Azure Performance Analyzer running in 3 minutes!

## Step 1: Install Dependencies

```bash
cd azure_dashboard

# Install Python dependencies
pip install -r requirements.txt
```

This installs:
- Streamlit (web framework)
- Pandas & NumPy (data processing)
- Plotly (interactive charts)
- Scikit-learn (forecasting)
- And more...

## Step 2: Launch the Application

```bash
cd python_app
streamlit run app.py
```

The app will automatically open in your browser at `http://localhost:8501`

## Step 3: Upload and Analyze

### Option A: Use Sample Data

1. Click "Browse files"
2. Navigate to `../data/sample-performance.csv`
3. Upload the file
4. Click "🚀 Start Analysis"
5. Explore your dashboard!

### Option B: Use Your Own Data

1. Prepare CSV/Excel files with columns:
   - timestamp, service, operation, duration, traceid, status
2. Upload one or multiple files
3. Click "Start Analysis"
4. View results instantly!

## What You'll See

### 📊 Dashboard
- Key metrics cards (operations, violations, bottlenecks)
- Interactive charts (hover, zoom, pan)
- Category distribution
- Compliance rate
- Timeline analysis

### Navigation Sidebar
- Switch between different views:
  - Dashboard
  - Outlier Analysis
  - Bottlenecks
  - Forecasting
  - Insights
  - Export

### Interactive Features
- **Click and drag** to zoom on charts
- **Hover** to see detailed data points
- **Filter** outliers by category
- **Download** results as CSV or JSON
- **Expand** sections for more details

## Example Workflow

```bash
# 1. Start the app
cd python_app
streamlit run app.py

# 2. In your browser:
# - Upload CSV/Excel files
# - Click "Start Analysis"
# - Navigate through different views
# - Download results from Export page

# 3. To stop:
# Press Ctrl+C in terminal
```

## Key Features

### Real-Time Analysis
- Upload → Analyze → Results in seconds
- No command-line knowledge needed
- Visual feedback with progress bars

### Interactive Visualizations
- **Plotly Charts**: Zoom, pan, hover for details
- **Multiple Views**: Bar, line, doughnut, heatmap charts
- **Responsive**: Works on desktop and tablets

### Multi-Page Interface
1. **Dashboard**: Overview with all key metrics
2. **Outlier Analysis**: Detailed tables with filters
3. **Bottlenecks**: Service rankings and heatmaps
4. **Forecasting**: Trend predictions with confidence
5. **Insights**: Prioritized recommendations
6. **Export**: Download JSON and CSV files

## Customization

### Change SLA Thresholds

Edit `python_app/config/sla_config.py`:

```python
SLA_THRESHOLDS = {
    'sql': {
        'threshold': 100,  # Change this value
        'unit': 'msec',
        # ...
    }
}
```

Restart the app to apply changes.

### Change Port

```bash
streamlit run app.py --server.port 8080
```

### Custom Upload Size Limit

Edit `python_app/.streamlit/config.toml`:

```toml
[server]
maxUploadSize = 500  # MB
```

## Common Commands

```bash
# Start app
streamlit run app.py

# Start on custom port
streamlit run app.py --server.port 8080

# Clear cache and restart
streamlit run app.py --server.runOnSave true

# View Streamlit docs
streamlit docs
```

## Troubleshooting

### "Port 8501 already in use"

**Windows:**
```bash
netstat -ano | findstr :8501
taskkill /PID <PID> /F
```

**Linux/Mac:**
```bash
lsof -ti:8501 | xargs kill -9
```

Then restart: `streamlit run app.py`

### "Module not found"

```bash
pip install -r ../requirements.txt
```

### App not opening in browser

Manually open: `http://localhost:8501`

### Upload fails

- Check file format (CSV or Excel only)
- Ensure file has proper columns
- Try smaller file first
- Increase upload limit in config

## Data Format

Your CSV/Excel should look like:

```csv
timestamp,service,operation,duration,traceid,status
2024-01-15 10:00:00,SQL,GetData,150,trace-001,success
2024-01-15 10:00:01,API,/api/quote,1200,trace-002,success
2024-01-15 10:00:02,Redis,cache_get,55,trace-003,success
```

See `../data/SAMPLE_DATA_FORMAT.md` for complete specification.

## Tips for Best Experience

1. **Use Chrome or Firefox** for best performance
2. **Start with sample data** to understand the interface
3. **Upload multiple files** for comprehensive analysis
4. **Explore all pages** to see different insights
5. **Download exports** for further processing
6. **Customize thresholds** to match your SLAs

## Next Steps

1. ✅ Analyze your data
2. 📊 Review all dashboard views
3. 💡 Read the insights and recommendations
4. 📥 Export results for reporting
5. ⚙️ Customize thresholds as needed
6. 🔄 Run regular analyses to track trends

## Help

- Full docs: `../PYTHON_README.md`
- Data format: `../data/SAMPLE_DATA_FORMAT.md`
- Architecture: `../CLAUDE.md`
- Node.js version: `../README.md` (for comparison)

---

**Ready? Run:** `streamlit run app.py` 🚀
