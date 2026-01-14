# Azure Performance Analyzer

A specialized **Node.js-based data analytics agent** for server observability and performance analysis. This tool analyzes CSV and Excel files containing Azure service metrics, identifies SLA violations, correlates data patterns, and generates comprehensive reports and interactive dashboards.

## Features

### Core Capabilities
- **Smart Data Parsing**: Automatically parses CSV and Excel files with intelligent column mapping
- **SLA Outlier Detection**: Identifies violations across multiple service categories:
  - SQL queries (>100ms)
  - Quote operations (>1000ms)
  - API transactions (>1000ms)
  - Kafka messages (>100ms)
  - Redis cache (>50ms)
  - Blob storage (>50ms)
  - JVM CPU/Memory (>70%)
  - SQL Server CPU/Memory (>70%)
  - Overall operations (>1000ms)
  - RADAR operations (>100ms)

### Advanced Analytics
- **Bottleneck Identification**: Automatically identifies services causing the most performance issues
- **Correlation Analysis**: Finds relationships between resource usage and performance degradation
- **Cascading Failure Detection**: Traces multi-service failures using trace IDs
- **Temporal Pattern Analysis**: Identifies peak problem hours and time-based trends

### Reporting & Visualization
- **Technical HTML Report**: Detailed analysis with all metrics and findings
- **Executive Summary**: High-level business impact report for leadership
- **Interactive Dashboard**: Beautiful visualizations with charts and graphs
- **Data Export**: JSON and CSV exports for further analysis
- **SLA Forecasting**: Predicts future performance trends

## Installation

```bash
# Clone or download this project
cd azure_dashboard

# Install dependencies
npm install

# Make analyzer executable (Linux/Mac)
chmod +x analyzer.js
```

## Quick Start

```bash
# Analyze all CSV/Excel files in a directory
node analyzer.js data/ --all

# Or use npm script
npm start data/ --all
```

## Usage

### Basic Commands

```bash
# Analyze with all outputs (reports, dashboard, exports)
node analyzer.js <data-path> --all

# Generate only HTML reports
node analyzer.js <data-path> --report

# Generate only interactive dashboard
node analyzer.js <data-path> --dashboard

# Export data only (JSON + CSV)
node analyzer.js <data-path> --export

# Custom output directory
node analyzer.js <data-path> --all --output ./my-reports
```

### Data Path Options
- **Single file**: `node analyzer.js data/performance.csv --all`
- **Directory**: `node analyzer.js data/ --all` (processes all CSV/Excel files)

### Additional Commands

```bash
# View current SLA threshold configuration
node analyzer.js config

# Display usage examples
node analyzer.js example

# Show help
node analyzer.js --help
```

## Data Format

The analyzer intelligently maps columns from your CSV/Excel files. It looks for common column names and automatically normalizes them.

### Supported Column Names

#### Time/Timestamp
- `time`, `timestamp`, `datetime`, `date`, `created_at`, `recorded_at`

#### Duration/Latency
- `duration`, `elapsed`, `time_taken`, `response_time`, `latency`

#### Service/Component
- `service`, `service_name`, `component`, `source`

#### Operations
- `operation`, `operation_name`, `op`, `action`, `method`

#### Identifiers
- `traceid`, `trace_id`, `traceId`, `correlationId`
- `operationid`, `operation_id`, `operationId`, `requestId`

#### Resource Metrics
- `cpu`, `cpu_usage`, `cpu_percent`
- `memory`, `memory_usage`, `mem_percent`

### Example CSV Structure

```csv
timestamp,service,operation,duration,traceid,status
2024-01-15 10:30:00,SQL,GetUserData,150,abc123,success
2024-01-15 10:30:05,API,/api/quotes,1200,def456,success
2024-01-15 10:30:10,Redis,cache_get,75,ghi789,success
```

### Unit Conversion

The analyzer automatically converts time units:
- **Seconds** → Milliseconds (×1000)
- **Minutes** → Milliseconds (×60000)
- **Milliseconds** → No conversion

Column names containing `sec`, `min`, `ms`, or `msec` help guide automatic conversion.

## Output Files

All outputs are saved to the `output/` directory (or custom directory via `--output`).

### Generated Files

1. **technical-report-[timestamp].html**
   - Comprehensive technical analysis
   - Detailed outlier tables by category
   - Bottleneck service rankings
   - Correlation findings
   - Technical recommendations

2. **executive-summary-[timestamp].html**
   - High-level business summary
   - Critical issues requiring attention
   - Impact assessment
   - Strategic recommendations

3. **dashboard-[timestamp].html**
   - Interactive visualizations
   - Real-time charts and graphs
   - Exportable data views
   - Drill-down capabilities

4. **performance-analysis-[timestamp].json**
   - Complete analysis data in JSON format
   - Outliers, correlations, forecasts
   - Machine-readable for integration

5. **outliers-export-[timestamp].csv**
   - All SLA violations in CSV format
   - Filterable and sortable in Excel

6. **bottlenecks-[timestamp].csv**
   - Top bottleneck services ranked

7. **insights-[timestamp].csv**
   - Actionable recommendations

8. **summary-[timestamp].txt**
   - Plain text summary report

## Configuration

### Customizing SLA Thresholds

Edit `config/sla-thresholds.json` to adjust thresholds for your environment:

```json
{
  "slaThresholds": {
    "sql": {
      "threshold": 100,
      "unit": "msec",
      "description": "SQL calls above 100 msec",
      "keywords": ["sql", "database", "query", "db"]
    },
    "api": {
      "threshold": 1000,
      "unit": "msec",
      "description": "API transactions above 1000 msec",
      "keywords": ["api", "transaction", "http", "request"]
    }
    // ... more categories
  }
}
```

### Column Mappings

Customize column name mappings in the same config file:

```json
{
  "columnMappings": {
    "duration": ["duration", "elapsed", "time_taken", "response_time"],
    "service": ["service", "service_name", "component"]
  }
}
```

## Architecture

```
azure_dashboard/
├── analyzer.js              # Main CLI entry point
├── package.json             # Dependencies and scripts
├── config/
│   └── sla-thresholds.json  # SLA configuration
├── lib/
│   ├── dataParser.js        # CSV/Excel parsing
│   ├── outlierDetector.js   # SLA violation detection
│   ├── correlationAnalyzer.js # Correlation & bottleneck analysis
│   ├── reportGenerator.js   # HTML report generation
│   ├── dashboardGenerator.js # Interactive dashboard
│   ├── exportUtils.js       # Data export utilities
│   └── forecastingEngine.js # SLA forecasting
└── output/                  # Generated reports (auto-created)
```

## Example Workflow

1. **Collect Data**: Export performance metrics from Azure services to CSV/Excel
2. **Analyze**: Run `node analyzer.js data/ --all`
3. **Review Reports**: Open HTML reports in browser
4. **Explore Dashboard**: Use interactive dashboard for deep analysis
5. **Export Data**: Use CSV/JSON exports for further processing
6. **Take Action**: Implement recommendations from insights

## Advanced Features

### SLA Forecasting

The analyzer uses historical trends to predict future SLA performance:
- Calculates trend direction (increasing/decreasing/stable)
- Predicts outlier rates for upcoming periods
- Provides confidence levels
- Generates proactive recommendations

### Bottleneck Analysis

Identifies services causing the most impact:
- Ranks services by severity score
- Combines frequency and impact magnitude
- Highlights cascading failures
- Suggests optimization priorities

### Correlation Detection

Finds relationships in your data:
- CPU/Memory vs Performance correlation
- Temporal pattern detection
- Multi-service failure tracking
- Resource constraint identification

## Use Cases

- **Performance Monitoring**: Daily/weekly analysis of service performance
- **Incident Response**: Rapid identification of bottlenecks during outages
- **Capacity Planning**: Trend analysis and forecasting for resource planning
- **SLA Compliance**: Track and report on service level agreements
- **Optimization**: Data-driven decisions for performance improvements

## NPM Scripts

```bash
# Run full analysis
npm start <data-path> -- --all

# Run specific analysis
npm run analyze <data-path> -- --report
npm run report <data-path>
npm run dashboard <data-path>

# View config
node analyzer.js config
```

## Troubleshooting

### Common Issues

**Error: Cannot find module**
```bash
npm install
```

**No outliers detected**
- Check that your data columns match expected names
- Verify duration values are in correct units
- Review SLA thresholds in config file

**Empty reports**
- Ensure CSV/Excel files are not empty
- Check file permissions
- Verify file format is compatible

## Performance Tips

- For large datasets (>100k records), consider processing in batches
- Use `--export` only when needed to speed up analysis
- Dashboard generation is the most resource-intensive operation

## Dependencies

- **csv-parser**: CSV file parsing
- **xlsx**: Excel file parsing
- **chart.js / chartjs-node-canvas**: Chart generation
- **commander**: CLI framework
- **chalk**: Terminal styling
- **ora**: Loading spinners
- **cli-table3**: Terminal tables
- **date-fns**: Date formatting
- **simple-statistics**: Statistical analysis
- **json2csv**: CSV export

## License

MIT

## Contributing

Contributions welcome! Areas for enhancement:
- Additional SLA categories
- More forecasting algorithms
- Custom visualization themes
- Integration with monitoring tools
- Real-time data streaming support

## Support

For issues or questions:
1. Check this README
2. Review example command output
3. Examine sample data format
4. Check configuration file

---

**Built with Node.js for Azure Performance Analysis**
