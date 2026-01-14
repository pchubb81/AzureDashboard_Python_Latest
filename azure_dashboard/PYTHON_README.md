# Azure Performance Analyzer - Python + Streamlit

A powerful **Python-based data analytics agent** with an interactive **Streamlit web interface** for Azure server observability and performance analysis.

## Features

### 🚀 Interactive Web Dashboard
- **Real-time Analysis**: Upload files and get instant insights
- **Interactive Visualizations**: Plotly charts with zoom, pan, and drill-down
- **Multi-Page Interface**: Organized views for different aspects of analysis
- **Responsive Design**: Works on desktop and tablet devices

### 📊 Core Analytics
- **Smart Data Parsing**: Handles CSV/Excel files with intelligent column mapping
- **SLA Monitoring**: Tracks 12 different performance categories
- **Outlier Detection**: Identifies violations across all services
- **Bottleneck Analysis**: Pinpoints services causing issues
- **Correlation Analysis**: Finds patterns and relationships
- **Forecasting**: Predicts future performance trends
- **Actionable Insights**: Generates recommendations automatically

### 🎨 Visualizations
- Outliers by Category (Bar Chart)
- SLA Compliance Rate (Doughnut Chart)
- Performance Distribution (Grouped Bar Chart)
- Bottleneck Services (Horizontal Bar Chart)
- Historical Trends (Line Chart)
- Category Forecasts (Bar Chart)
- Timeline Analysis (Hourly Distribution)
- Service Heatmap

## Installation

### Prerequisites
- Python 3.8 or higher
- pip package manager

### Setup

```bash
# Navigate to Python app directory
cd azure_dashboard/python_app

# Install dependencies
pip install -r ../requirements.txt
```

## Quick Start

### 1. Launch the Application

```bash
# From the python_app directory
streamlit run app.py
```

The application will open in your default web browser at `http://localhost:8501`

### 2. Upload Your Data

1. Click on the file uploader
2. Select one or more CSV/Excel files
3. Click "Start Analysis"
4. View your results in the interactive dashboard!

### 3. Explore the Dashboard

Navigate through different views:
- **📊 Dashboard**: Overview with key metrics and charts
- **📈 Outlier Analysis**: Detailed outlier tables and statistics
- **🎯 Bottlenecks**: Service bottleneck identification
- **🔮 Forecasting**: Trend analysis and predictions
- **💡 Insights**: Actionable recommendations
- **📥 Export**: Download results in JSON/CSV

## Application Structure

```
python_app/
├── app.py                  # Main Streamlit application
├── config/
│   ├── __init__.py
│   └── sla_config.py       # SLA thresholds and settings
├── modules/
│   ├── __init__.py
│   ├── data_parser.py      # CSV/Excel parsing
│   ├── outlier_detector.py # SLA violation detection
│   ├── correlation_analyzer.py # Bottleneck & correlation analysis
│   ├── forecasting_engine.py # Trend forecasting
│   └── visualizations.py   # Plotly chart generation
└── README.md
```

## Data Format

The application accepts CSV and Excel files with the following columns:

### Required/Recommended Columns
- **timestamp/time**: Date and time of the event
- **service**: Name of the service (SQL, API, Kafka, etc.)
- **operation**: Operation being performed
- **duration**: Response time (automatically converted to milliseconds)
- **traceid**: Trace ID for correlation (optional)
- **status**: Status of the operation (optional)

### Example CSV

```csv
timestamp,service,operation,duration,traceid,status
2024-01-15 10:00:00,SQL Database,GetUserQuery,150,trace-001,success
2024-01-15 10:00:01,API Gateway,/api/quotes,1200,trace-002,success
2024-01-15 10:00:02,Redis Cache,cache_get,55,trace-003,success
2024-01-15 10:00:03,Kafka Stream,process_message,120,trace-004,success
```

## Configuration

### SLA Thresholds

Edit `config/sla_config.py` to customize thresholds:

```python
SLA_THRESHOLDS = {
    'sql': {
        'threshold': 100,  # milliseconds
        'unit': 'msec',
        'description': 'SQL calls above 100 msec',
        'keywords': ['sql', 'database', 'query', 'db']
    },
    # ... more categories
}
```

### Monitored Categories

1. **SQL Queries** (>100ms)
2. **Quote Operations** (>1000ms)
3. **API Transactions** (>1000ms)
4. **Kafka Messages** (>100ms)
5. **Redis Cache** (>50ms)
6. **Blob Storage** (>50ms)
7. **JVM CPU** (>70%)
8. **JVM Memory** (>70%)
9. **SQL Server CPU** (>70%)
10. **SQL Server Memory** (>70%)
11. **Overall Operations** (>1000ms)
12. **RADAR Operations** (>100ms)

## Features in Detail

### 📊 Dashboard Overview
- **Key Metrics**: Total operations, violations, bottlenecks, critical issues
- **Category Distribution**: Bar chart showing violations by category
- **Compliance Rate**: Doughnut chart with compliance percentage
- **Performance Distribution**: Compare max, avg, and thresholds
- **Timeline Analysis**: Hourly distribution of outliers

### 📈 Outlier Analysis
- **Filterable Table**: View all outliers or filter by category
- **Downloadable Data**: Export outliers as CSV
- **Category Statistics**: View detailed stats for each category
- **Sorting**: Sort by duration, service, or time

### 🎯 Bottleneck Analysis
- **Severity Ranking**: Services ranked by severity score
- **Service Heatmap**: Visual representation of bottleneck metrics
- **Detailed Breakdown**: Outlier count, average impact, total impact
- **Interactive Charts**: Click to explore data points

### 🔮 Forecasting
- **Trend Analysis**: Identifies if performance is improving or degrading
- **Multi-Period Predictions**: Forecasts for next 3 periods
- **Confidence Levels**: Shows prediction confidence
- **Category Forecasts**: Individual predictions per category
- **Recommendations**: Actionable advice based on trends

### 💡 Insights
- **Priority-Based**: Grouped by Critical, High, and Medium priority
- **Categorized**: Organized by Performance, Infrastructure, Database, etc.
- **Actionable**: Each insight includes specific recommendations
- **Comprehensive**: Covers all major issues found in analysis

### 📥 Export Options
- **JSON Export**: Complete analysis data
- **Outliers CSV**: All SLA violations
- **Bottlenecks CSV**: Service bottleneck data
- **Timestamped Files**: Each export includes timestamp

## Advanced Usage

### Running on a Custom Port

```bash
streamlit run app.py --server.port 8080
```

### Running with Custom Configuration

```bash
# Set environment variables
export STREAMLIT_SERVER_PORT=8080
export STREAMLIT_SERVER_ADDRESS=0.0.0.0

streamlit run app.py
```

### Deploying to Production

For production deployment:

```bash
# Install production dependencies
pip install -r ../requirements.txt

# Run with production settings
streamlit run app.py --server.address=0.0.0.0 --server.port=8501
```

## Customization

### Adding New SLA Categories

1. Edit `config/sla_config.py`:
```python
SLA_THRESHOLDS['new_service'] = {
    'threshold': 200,
    'unit': 'msec',
    'description': 'New service above 200 msec',
    'keywords': ['new', 'service']
}

CATEGORY_NAMES['new_service'] = 'New Service'
```

2. The application will automatically detect and analyze the new category!

### Custom Visualizations

Add new charts in `modules/visualizations.py`:

```python
def create_custom_chart(self, data):
    fig = go.Figure(...)
    return fig
```

Then use in `app.py`:
```python
fig = self.visualizations.create_custom_chart(data)
st.plotly_chart(fig, use_container_width=True)
```

### Styling

Modify CSS in `app.py`:

```python
st.markdown("""
<style>
    .your-custom-class {
        /* your styles */
    }
</style>
""", unsafe_allow_html=True)
```

## Troubleshooting

### Port Already in Use

```bash
# Kill process on port 8501
# Windows:
netstat -ano | findstr :8501
taskkill /PID <PID> /F

# Linux/Mac:
lsof -ti:8501 | xargs kill -9
```

### Import Errors

```bash
# Reinstall dependencies
pip install --upgrade -r ../requirements.txt
```

### Large File Upload Issues

Increase Streamlit's file upload limit:

```bash
streamlit run app.py --server.maxUploadSize=500
```

Or create `.streamlit/config.toml`:
```toml
[server]
maxUploadSize = 500
```

## Performance Tips

- **Large Datasets**: For files >100k records, consider sampling
- **Multiple Files**: Upload files in batches if experiencing slowness
- **Browser**: Use Chrome or Firefox for best performance
- **Memory**: Ensure sufficient RAM for large analyses

## Development

### Project Structure

```
python_app/
├── app.py                     # Streamlit UI and main logic
├── config/
│   └── sla_config.py          # Configuration
├── modules/
│   ├── data_parser.py         # Data parsing logic
│   ├── outlier_detector.py    # Outlier detection
│   ├── correlation_analyzer.py # Correlation analysis
│   ├── forecasting_engine.py  # Forecasting algorithms
│   └── visualizations.py      # Plotly visualizations
└── __init__.py
```

### Adding Features

1. **New Analysis Module**: Create in `modules/`
2. **Update UI**: Add new page in `app.py`
3. **New Visualization**: Add method to `visualizations.py`
4. **Configuration**: Update `sla_config.py`

## Dependencies

Key packages:
- **streamlit**: Web application framework
- **pandas**: Data manipulation
- **plotly**: Interactive visualizations
- **scikit-learn**: Machine learning for forecasting
- **numpy**: Numerical operations
- **openpyxl**: Excel file support

See `requirements.txt` for complete list.

## Comparison: Python vs Node.js

| Feature | Python + Streamlit | Node.js CLI |
|---------|-------------------|-------------|
| **Interface** | Interactive web UI | Command-line |
| **Visualization** | Real-time interactive charts | Static HTML reports |
| **Ease of Use** | Click and upload | Terminal commands |
| **Deployment** | Web server | Standalone script |
| **Best For** | Interactive analysis | Automated reporting |
| **Learning Curve** | Lower | Moderate |

## Examples

### Example 1: Quick Analysis

```bash
# Start app
streamlit run app.py

# 1. Upload sample-performance.csv
# 2. Click "Start Analysis"
# 3. Explore dashboard!
```

### Example 2: Export Results

```bash
# After analysis:
# 1. Navigate to Export page
# 2. Download JSON for complete data
# 3. Download CSVs for specific datasets
```

### Example 3: Custom Thresholds

```python
# Edit config/sla_config.py
SLA_THRESHOLDS['sql']['threshold'] = 150  # Change from 100 to 150

# Restart app
streamlit run app.py
```

## Support

- Check `../QUICKSTART.md` for quick start guide
- See `../data/SAMPLE_DATA_FORMAT.md` for data format details
- Review `../CLAUDE.md` for architecture information

## License

MIT

---

**Built with Python, Streamlit, and Plotly for powerful interactive analytics! 🚀**
