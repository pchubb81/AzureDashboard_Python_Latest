"""
SLA Configuration
Define all SLA thresholds and column mappings
"""

SLA_THRESHOLDS = {
    'sql': {
        'threshold': 100,
        'unit': 'msec',
        'description': 'SQL calls above 100 msec',
        'keywords': ['sql', 'database', 'query', 'db', 'mssql', 'postgres']
    },
    'quote': {
        'threshold': 1000,
        'unit': 'msec',
        'description': 'Quote outliers above 1000 msec',
        'keywords': ['quote', 'quotes', 'quotation', 'pricing']
    },
    'api': {
        'threshold': 1000,
        'unit': 'msec',
        'description': 'API transactions above 1000 msec',
        'keywords': ['api', 'transaction', 'http', 'request', 'response', 'rest']
    },
    'kafka': {
        'threshold': 100,
        'unit': 'msec',
        'description': 'Kafka outliers above 100 msec',
        'keywords': ['kafka', 'message', 'queue', 'stream', 'topic']
    },
    'redis': {
        'threshold': 50,
        'unit': 'msec',
        'description': 'Redis cache above 50 msec',
        'keywords': ['redis', 'cache', 'memcache', 'memory']
    },
    'blob': {
        'threshold': 50,
        'unit': 'msec',
        'description': 'Blob outliers above 50 msec',
        'keywords': ['blob', 'storage', 'azure_blob', 's3']
    },
    'jvm_cpu': {
        'threshold': 70,
        'unit': 'percent',
        'description': 'JVM CPU above 70%',
        'keywords': ['jvm_cpu', 'java_cpu', 'jvm']
    },
    'jvm_memory': {
        'threshold': 70,
        'unit': 'percent',
        'description': 'JVM Memory above 70%',
        'keywords': ['jvm_memory', 'java_memory', 'heap', 'jvm']
    },
    'sqlserver_cpu': {
        'threshold': 70,
        'unit': 'percent',
        'description': 'SQL Server CPU above 70%',
        'keywords': ['sqlserver_cpu', 'mssql_cpu', 'server_cpu']
    },
    'sqlserver_memory': {
        'threshold': 70,
        'unit': 'percent',
        'description': 'SQL Server Memory above 70%',
        'keywords': ['sqlserver_memory', 'mssql_memory', 'server_memory']
    },
    'overall': {
        'threshold': 1000,
        'unit': 'msec',
        'description': 'Overall operations above 1000 msec',
        'keywords': ['overall', 'traceid', 'operationid', 'operation', 'trace']
    },
    'radar': {
        'threshold': 100,
        'unit': 'msec',
        'description': 'RADAR outliers above 100 msec',
        'keywords': ['radar']
    }
}

COLUMN_MAPPINGS = {
    'time': ['time', 'timestamp', 'datetime', 'date', 'created_at', 'recorded_at'],
    'duration': ['duration', 'elapsed', 'time_taken', 'response_time', 'latency',
                 'duration_msec', 'duration_ms', 'elapsed_time'],
    'operation': ['operation', 'operation_name', 'op', 'action', 'method', 'endpoint'],
    'traceid': ['traceid', 'trace_id', 'traceId', 'correlationId', 'correlation_id'],
    'operationid': ['operationid', 'operation_id', 'operationId', 'requestId', 'request_id'],
    'service': ['service', 'service_name', 'component', 'source', 'application'],
    'status': ['status', 'status_code', 'statusCode', 'result', 'outcome'],
    'cpu': ['cpu', 'cpu_usage', 'cpu_percent', 'processor', 'cpu_utilization'],
    'memory': ['memory', 'memory_usage', 'mem_percent', 'ram', 'memory_utilization']
}

UNIT_CONVERSIONS = {
    'sec_to_msec': 1000,
    'min_to_msec': 60000,
    'ms_to_msec': 1,
    'msec_to_msec': 1
}

# Category display names
CATEGORY_NAMES = {
    'sql': 'SQL Queries',
    'quote': 'Quote Operations',
    'api': 'API Transactions',
    'kafka': 'Kafka Messages',
    'redis': 'Redis Cache',
    'blob': 'Blob Storage',
    'jvm_cpu': 'JVM CPU Usage',
    'jvm_memory': 'JVM Memory Usage',
    'sqlserver_cpu': 'SQL Server CPU',
    'sqlserver_memory': 'SQL Server Memory',
    'overall': 'Overall Operations',
    'radar': 'RADAR Operations'
}

# Visualization colors
CHART_COLORS = {
    'primary': '#667eea',
    'secondary': '#764ba2',
    'success': '#2ecc71',
    'warning': '#f39c12',
    'danger': '#e74c3c',
    'info': '#3498db',
    'dark': '#2c3e50',
    'light': '#ecf0f1'
}
