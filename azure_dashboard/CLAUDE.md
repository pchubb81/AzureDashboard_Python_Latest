# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

**Azure Performance Analyzer** - A specialized Node.js-based data analytics agent for server observability and performance analysis. This standalone application analyzes CSV/Excel files containing Azure service metrics, identifies SLA violations, performs correlation analysis, and generates comprehensive reports and interactive dashboards.

## Development Commands

```bash
# Install dependencies
npm install

# Run analyzer on data directory
node analyzer.js data/ --all

# Or use npm scripts
npm start data/ --all

# Generate only reports
node analyzer.js data/ --report

# Generate only dashboard
node analyzer.js data/ --dashboard

# Export data only
node analyzer.js data/ --export

# View configuration
node analyzer.js config

# See examples
node analyzer.js example
```

## Architecture

### Module Structure

```
azure_dashboard/
├── analyzer.js              # Main CLI entry point with Commander.js
├── package.json             # Node.js dependencies
├── config/
│   └── sla-thresholds.json  # Configurable SLA thresholds and mappings
├── lib/                     # Core modules
│   ├── dataParser.js        # CSV/Excel parsing with smart column mapping
│   ├── outlierDetector.js   # SLA violation detection engine
│   ├── correlationAnalyzer.js # Bottleneck & correlation analysis
│   ├── reportGenerator.js   # HTML report generation (Technical + Executive)
│   ├── dashboardGenerator.js # Interactive dashboard with Chart.js
│   ├── exportUtils.js       # JSON/CSV export utilities
│   └── forecastingEngine.js # SLA trend forecasting
├── output/                  # Generated reports (auto-created)
└── data/                    # Input data location
```

### Key Design Patterns

1. **Modular Architecture**: Each analyzer component is a separate ES6 module
2. **Configuration-Driven**: SLA thresholds and column mappings are externally configurable
3. **Smart Data Parsing**: Automatic column name recognition and unit conversion
4. **Progressive Enhancement**: CLI with spinners, colors, and tables for great UX
5. **Multiple Output Formats**: HTML, JSON, CSV, plain text for different audiences

### Core Workflow

1. **Parse** → DataParser reads CSV/Excel, normalizes columns, converts units
2. **Detect** → OutlierDetector identifies SLA violations by category
3. **Analyze** → CorrelationAnalyzer finds bottlenecks and patterns
4. **Forecast** → ForecastingEngine predicts future trends
5. **Report** → Generates technical reports, executive summaries, dashboards
6. **Export** → Outputs JSON/CSV for further processing

## SLA Categories

The analyzer monitors these SLA categories (configurable in `config/sla-thresholds.json`):

- **SQL**: Database queries >100ms
- **Quote**: Quote operations >1000ms
- **API**: API transactions >1000ms
- **Kafka**: Message processing >100ms
- **Redis**: Cache operations >50ms
- **Blob**: Storage operations >50ms
- **JVM CPU/Memory**: Resource usage >70%
- **SQL Server CPU/Memory**: Resource usage >70%
- **Overall**: Operations with trace IDs >1000ms
- **RADAR**: RADAR service operations >100ms

## Key Dependencies

### Data Processing
- **csv-parser**: Streaming CSV parser
- **xlsx**: Excel file reader/writer
- **simple-statistics**: Statistical calculations for forecasting

### CLI & Display
- **commander**: Command-line interface framework
- **chalk**: Terminal string styling
- **ora**: Elegant terminal spinners
- **cli-table3**: Beautiful terminal tables

### Reporting
- **chart.js + chartjs-node-canvas**: Chart generation for dashboards
- **date-fns**: Date formatting and manipulation
- **json2csv**: JSON to CSV conversion

## Integration Points

### Input
- Reads CSV and Excel files from filesystem
- Supports single files or entire directories
- Automatically maps common column name variations

### Output
- HTML reports (Technical + Executive) in `output/`
- Interactive dashboard with embedded Chart.js
- JSON exports for programmatic consumption
- CSV exports for Excel/BI tool integration
- Plain text summaries for emails/notifications

### Future Integration Ideas
- Azure Monitor API for real-time data collection
- Application Insights integration
- Automated email reports
- Slack/Teams notifications
- Historical database storage

## Notes

- All modules use ES6 imports (set `"type": "module"` in package.json)
- Smart column mapping handles various naming conventions
- Automatic time unit conversion (sec → msec)
- Null/empty data is filtered automatically
- Trace IDs enable cascading failure detection
- Forecasting uses simple linear regression with moving averages
