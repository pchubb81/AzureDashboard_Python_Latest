# Quick Start Guide

Get your Azure Performance Analyzer up and running in 5 minutes!

## Step 1: Install Dependencies

```bash
cd azure_dashboard
npm install
```

This installs all required Node.js packages.

## Step 2: Test with Sample Data

The project includes sample data to test immediately:

```bash
node analyzer.js data/sample-performance.csv --all
```

This will:
- Parse the sample CSV file
- Detect SLA outliers
- Generate reports, dashboard, and exports
- Display results in your terminal

## Step 3: View Results

Open the generated files in the `output/` directory:

1. **Technical Report**: `technical-report-[timestamp].html`
   - Open in your browser for detailed analysis

2. **Executive Summary**: `executive-summary-[timestamp].html`
   - High-level business summary

3. **Interactive Dashboard**: `dashboard-[timestamp].html`
   - Charts, graphs, and visualizations

4. **Data Exports**: JSON and CSV files
   - For further processing or BI tools

## Step 4: Analyze Your Own Data

### Prepare Your Data

Create a CSV or Excel file with columns like:
- `timestamp` (date/time)
- `service` (service name)
- `operation` (what was done)
- `duration` (response time in ms)
- `traceid` (optional, for correlation)

Example:
```csv
timestamp,service,operation,duration,status
2024-01-15 10:00:00,SQL,GetData,150,success
2024-01-15 10:00:01,API,/api/quote,1200,success
```

See `data/SAMPLE_DATA_FORMAT.md` for complete format guide.

### Run Analysis

```bash
# Single file
node analyzer.js path/to/your-data.csv --all

# Directory of files
node analyzer.js path/to/data-folder/ --all
```

## Step 5: Customize SLA Thresholds (Optional)

Edit `config/sla-thresholds.json` to adjust thresholds for your needs:

```json
{
  "slaThresholds": {
    "sql": {
      "threshold": 100,  // Change to your SLA
      "unit": "msec"
    }
  }
}
```

## Common Commands

```bash
# Full analysis (default)
node analyzer.js data/ --all

# Only reports
node analyzer.js data/ --report

# Only dashboard
node analyzer.js data/ --dashboard

# Only exports
node analyzer.js data/ --export

# Custom output location
node analyzer.js data/ --all --output ./my-reports

# View config
node analyzer.js config

# See examples
node analyzer.js example

# Help
node analyzer.js --help
```

## What You Get

### Terminal Output
- Real-time progress with spinners
- Summary tables with color-coding
- Top bottleneck services
- Critical insights and recommendations

### HTML Reports
- **Technical Report**: Detailed analysis with all metrics
- **Executive Summary**: Business-focused summary
- **Interactive Dashboard**: Charts and visualizations

### Data Exports
- **JSON**: Complete analysis data
- **CSV**: Outliers, bottlenecks, insights

## Next Steps

1. **Review Reports**: Check generated HTML files
2. **Analyze Insights**: Read critical and high-priority recommendations
3. **Take Action**: Implement suggested optimizations
4. **Monitor Trends**: Run regularly to track improvements
5. **Customize**: Adjust thresholds and categories as needed

## Troubleshooting

### "Cannot find module"
```bash
npm install
```

### "No outliers detected"
- Check your data has duration/latency columns
- Verify thresholds in `config/sla-thresholds.json`
- Ensure values are in milliseconds or will be converted

### "Permission denied"
On Linux/Mac, make analyzer executable:
```bash
chmod +x analyzer.js
```

## Tips

- Use descriptive service names in your data
- Include timestamps for temporal analysis
- Add trace IDs to track multi-service operations
- Run regularly (daily/weekly) to track trends
- Keep historical data for better forecasting

## Getting Help

- Read `README.md` for full documentation
- Check `data/SAMPLE_DATA_FORMAT.md` for data format
- See `CLAUDE.md` for architecture details
- Review sample data in `data/sample-performance.csv`

---

**Ready to analyze? Run:** `node analyzer.js data/sample-performance.csv --all`
