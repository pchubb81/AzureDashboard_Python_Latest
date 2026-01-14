# Sample Data Format

This document explains the expected data format for the Azure Performance Analyzer.

## Supported File Types

- CSV files (`.csv`)
- Excel files (`.xlsx`, `.xls`)

## Required Columns

The analyzer is flexible and will automatically map columns. At minimum, you should have:

1. **A time/date column** (optional but recommended)
2. **A service or operation identifier**
3. **A performance metric** (duration, CPU, memory, etc.)

## Sample CSV Templates

### Performance Metrics CSV

```csv
timestamp,service,operation,duration,traceid,status
2024-01-15 10:30:00,SQL Database,GetUserQuery,150,trace-001,success
2024-01-15 10:30:01,API Gateway,/api/quotes,1200,trace-002,success
2024-01-15 10:30:02,Redis Cache,cache_get,55,trace-003,success
2024-01-15 10:30:03,Kafka Stream,process_message,120,trace-004,success
2024-01-15 10:30:04,Blob Storage,upload_file,75,trace-005,success
2024-01-15 10:30:05,SQL Database,GetOrderQuery,200,trace-006,success
2024-01-15 10:30:06,API Gateway,/api/orders,950,trace-007,success
```

### Resource Monitoring CSV

```csv
timestamp,service,cpu_usage,memory_usage,status
2024-01-15 10:30:00,JVM Application,75,68,healthy
2024-01-15 10:30:05,JVM Application,82,71,warning
2024-01-15 10:30:10,SQL Server,45,55,healthy
2024-01-15 10:30:15,SQL Server,78,73,warning
```

### Combined Metrics CSV

```csv
timestamp,service,operation,duration_msec,cpu_percent,memory_percent,traceid,operationid
2024-01-15 10:30:00,Quote Service,CalculateQuote,1150,72,65,abc-123,op-001
2024-01-15 10:30:01,RADAR Service,ProcessRadar,95,45,50,abc-124,op-002
2024-01-15 10:30:02,SQL Database,ComplexQuery,180,NULL,NULL,abc-125,op-003
```

## Column Name Variations

The analyzer recognizes multiple variations of column names:

### Time Columns
- `time`, `timestamp`, `datetime`, `date`, `created_at`, `recorded_at`

### Duration Columns (Performance)
- `duration`, `elapsed`, `time_taken`, `response_time`, `latency`, `duration_msec`, `duration_ms`

### Service Columns
- `service`, `service_name`, `component`, `source`, `application`

### Operation Columns
- `operation`, `operation_name`, `op`, `action`, `method`, `endpoint`

### Trace ID Columns
- `traceid`, `trace_id`, `traceId`, `correlationId`, `correlation_id`

### Operation ID Columns
- `operationid`, `operation_id`, `operationId`, `requestId`, `request_id`

### CPU Columns
- `cpu`, `cpu_usage`, `cpu_percent`, `processor`, `cpu_utilization`

### Memory Columns
- `memory`, `memory_usage`, `mem_percent`, `ram`, `memory_utilization`

### Status Columns
- `status`, `status_code`, `statusCode`, `result`, `outcome`

## Service Type Identification

The analyzer uses keywords to identify service types:

### SQL Services
Keywords: `sql`, `database`, `query`, `db`, `mssql`, `postgres`, `mysql`

### API Services
Keywords: `api`, `transaction`, `http`, `request`, `response`, `rest`, `endpoint`

### Quote Services
Keywords: `quote`, `quotes`, `quotation`, `pricing`

### Kafka Services
Keywords: `kafka`, `message`, `queue`, `stream`, `topic`

### Redis Services
Keywords: `redis`, `cache`, `memcache`

### Blob Storage Services
Keywords: `blob`, `storage`, `azure_blob`, `s3`, `object_storage`

### JVM Services
Keywords: `jvm`, `java`, `heap`

### SQL Server (system resources)
Keywords: `sqlserver`, `mssql`, `sql_server`

### RADAR Services
Keywords: `radar`

## Time Units

The analyzer automatically converts time units:

### Automatic Detection
- Values < 10 are assumed to be **seconds** (converted to milliseconds)
- Values >= 10 are assumed to be **milliseconds**
- Column names with `sec` are treated as **seconds**
- Column names with `msec` or `ms` are treated as **milliseconds**

### Best Practice
Use explicit unit names in column headers:
- `duration_msec` (milliseconds)
- `duration_sec` (seconds)
- `latency_ms` (milliseconds)

## Percentage Values

Resource usage (CPU, memory) can be provided as:
- Decimal (0-1): `0.75` = 75%
- Percentage (0-100): `75` = 75%

The analyzer automatically normalizes to 0-100 range.

## Example Excel Structure

You can use multiple sheets in Excel files:

### Sheet 1: "API_Performance"
| timestamp | service | operation | duration_msec | status |
|-----------|---------|-----------|---------------|--------|
| 2024-01-15 10:30:00 | API | /api/users | 250 | 200 |
| 2024-01-15 10:30:01 | API | /api/quotes | 1100 | 200 |

### Sheet 2: "Database_Performance"
| timestamp | service | query_name | duration_msec | rows_affected |
|-----------|---------|------------|---------------|---------------|
| 2024-01-15 10:30:00 | SQL | GetUsers | 120 | 150 |
| 2024-01-15 10:30:01 | SQL | GetQuotes | 180 | 45 |

## Handling Missing Data

- **Null values**: Automatically filtered out
- **Empty strings**: Treated as null
- **Invalid numbers**: Skipped with warning

The analyzer only processes rows with valid data.

## Creating Sample Data

To test the analyzer, create a CSV file:

```csv
timestamp,service,operation,duration,status
2024-01-15 10:00:00,SQL,GetData,50,success
2024-01-15 10:01:00,SQL,GetData,150,success
2024-01-15 10:02:00,API,/api/quote,900,success
2024-01-15 10:03:00,API,/api/quote,1200,timeout
2024-01-15 10:04:00,Redis,cache_get,45,success
2024-01-15 10:05:00,Redis,cache_get,65,success
2024-01-15 10:06:00,Kafka,process,80,success
2024-01-15 10:07:00,Kafka,process,150,success
```

Save as `sample.csv` and run:
```bash
node analyzer.js sample.csv --all
```

## Tips

1. **Include timestamps** for temporal analysis
2. **Use trace IDs** to track multi-service transactions
3. **Consistent naming** helps with automatic categorization
4. **Add context columns** like `environment`, `region` for filtering
5. **Multiple files** are OK - analyzer processes entire directories

## Questions?

See the main README.md for full documentation and examples.
