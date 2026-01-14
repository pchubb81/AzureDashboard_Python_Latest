import fs from 'fs';

class OutlierDetector {
  constructor(configPath) {
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));
    this.slaThresholds = config.slaThresholds;
  }

  /**
   * Detect all SLA outliers in the dataset
   */
  detectOutliers(data) {
    const outliers = {
      sql: [],
      quote: [],
      api: [],
      kafka: [],
      redis: [],
      blob: [],
      jvm_cpu: [],
      jvm_memory: [],
      sqlserver_cpu: [],
      sqlserver_memory: [],
      overall: [],
      radar: [],
      summary: {}
    };

    data.forEach((row, index) => {
      // SQL outliers
      if (this.matchesService(row, this.slaThresholds.sql.keywords)) {
        const duration = this.extractDuration(row);
        if (duration !== null && duration > this.slaThresholds.sql.threshold) {
          outliers.sql.push({ ...row, _index: index, _duration: duration });
        }
      }

      // Quote outliers
      if (this.matchesService(row, this.slaThresholds.quote.keywords)) {
        const duration = this.extractDuration(row);
        if (duration !== null && duration > this.slaThresholds.quote.threshold) {
          outliers.quote.push({ ...row, _index: index, _duration: duration });
        }
      }

      // API outliers
      if (this.matchesService(row, this.slaThresholds.api.keywords)) {
        const duration = this.extractDuration(row);
        if (duration !== null && duration > this.slaThresholds.api.threshold) {
          outliers.api.push({ ...row, _index: index, _duration: duration });
        }
      }

      // Kafka outliers
      if (this.matchesService(row, this.slaThresholds.kafka.keywords)) {
        const duration = this.extractDuration(row);
        if (duration !== null && duration > this.slaThresholds.kafka.threshold) {
          outliers.kafka.push({ ...row, _index: index, _duration: duration });
        }
      }

      // Redis outliers
      if (this.matchesService(row, this.slaThresholds.redis.keywords)) {
        const duration = this.extractDuration(row);
        if (duration !== null && duration > this.slaThresholds.redis.threshold) {
          outliers.redis.push({ ...row, _index: index, _duration: duration });
        }
      }

      // Blob outliers
      if (this.matchesService(row, this.slaThresholds.blob.keywords)) {
        const duration = this.extractDuration(row);
        if (duration !== null && duration > this.slaThresholds.blob.threshold) {
          outliers.blob.push({ ...row, _index: index, _duration: duration });
        }
      }

      // JVM CPU outliers
      if (this.matchesService(row, this.slaThresholds.jvm.cpu.keywords)) {
        const cpu = this.extractMetric(row, 'cpu');
        if (cpu !== null && cpu > this.slaThresholds.jvm.cpu.threshold) {
          outliers.jvm_cpu.push({ ...row, _index: index, _cpu: cpu });
        }
      }

      // JVM Memory outliers
      if (this.matchesService(row, this.slaThresholds.jvm.memory.keywords)) {
        const memory = this.extractMetric(row, 'memory');
        if (memory !== null && memory > this.slaThresholds.jvm.memory.threshold) {
          outliers.jvm_memory.push({ ...row, _index: index, _memory: memory });
        }
      }

      // SQL Server CPU outliers
      if (this.matchesService(row, this.slaThresholds.sqlserver.cpu.keywords)) {
        const cpu = this.extractMetric(row, 'cpu');
        if (cpu !== null && cpu > this.slaThresholds.sqlserver.cpu.threshold) {
          outliers.sqlserver_cpu.push({ ...row, _index: index, _cpu: cpu });
        }
      }

      // SQL Server Memory outliers
      if (this.matchesService(row, this.slaThresholds.sqlserver.memory.keywords)) {
        const memory = this.extractMetric(row, 'memory');
        if (memory !== null && memory > this.slaThresholds.sqlserver.memory.threshold) {
          outliers.sqlserver_memory.push({ ...row, _index: index, _memory: memory });
        }
      }

      // Overall outliers (traceid, operationid)
      if (this.matchesService(row, this.slaThresholds.overall.keywords) ||
          row.traceid || row.operationid) {
        const duration = this.extractDuration(row);
        if (duration !== null && duration > this.slaThresholds.overall.threshold) {
          outliers.overall.push({ ...row, _index: index, _duration: duration });
        }
      }

      // RADAR outliers
      if (this.matchesService(row, this.slaThresholds.radar.keywords)) {
        const duration = this.extractDuration(row);
        if (duration !== null && duration > this.slaThresholds.radar.threshold) {
          outliers.radar.push({ ...row, _index: index, _duration: duration });
        }
      }
    });

    // Generate summary statistics
    outliers.summary = this.generateSummary(outliers, data.length);

    return outliers;
  }

  /**
   * Check if a row matches any of the service keywords
   */
  matchesService(row, keywords) {
    const searchFields = [
      row.service,
      row.operation,
      row.component,
      row._sourceFile
    ].filter(Boolean).map(v => String(v).toLowerCase());

    return keywords.some(keyword =>
      searchFields.some(field => field.includes(keyword.toLowerCase()))
    );
  }

  /**
   * Extract duration value from row
   */
  extractDuration(row) {
    if (row.duration !== null && row.duration !== undefined) {
      return parseFloat(row.duration);
    }

    // Check alternative fields
    const altFields = ['elapsed', 'time_taken', 'response_time', 'latency', '_duration'];
    for (const field of altFields) {
      if (row[field] !== null && row[field] !== undefined) {
        return parseFloat(row[field]);
      }
    }

    return null;
  }

  /**
   * Extract metric value (CPU/Memory) from row
   */
  extractMetric(row, metricType) {
    if (row[metricType] !== null && row[metricType] !== undefined) {
      return parseFloat(row[metricType]);
    }

    // Check alternative fields
    const altFields = metricType === 'cpu'
      ? ['cpu_usage', 'cpu_percent', 'processor']
      : ['memory_usage', 'mem_percent', 'ram'];

    for (const field of altFields) {
      if (row[field] !== null && row[field] !== undefined) {
        return parseFloat(row[field]);
      }
    }

    return null;
  }

  /**
   * Generate summary statistics for outliers
   */
  generateSummary(outliers, totalRecords) {
    const summary = {
      totalRecords,
      totalOutliers: 0,
      outlierPercentage: 0,
      categories: {}
    };

    const categories = [
      'sql', 'quote', 'api', 'kafka', 'redis', 'blob',
      'jvm_cpu', 'jvm_memory', 'sqlserver_cpu', 'sqlserver_memory',
      'overall', 'radar'
    ];

    categories.forEach(cat => {
      const count = outliers[cat].length;
      summary.totalOutliers += count;

      if (count > 0) {
        const durations = outliers[cat]
          .map(o => o._duration || o._cpu || o._memory)
          .filter(v => v !== undefined);

        summary.categories[cat] = {
          count,
          percentage: ((count / totalRecords) * 100).toFixed(2),
          min: durations.length > 0 ? Math.min(...durations).toFixed(2) : 0,
          max: durations.length > 0 ? Math.max(...durations).toFixed(2) : 0,
          avg: durations.length > 0 ? (durations.reduce((a, b) => a + b, 0) / durations.length).toFixed(2) : 0,
          threshold: this.getThreshold(cat)
        };
      }
    });

    summary.outlierPercentage = ((summary.totalOutliers / totalRecords) * 100).toFixed(2);

    return summary;
  }

  /**
   * Get threshold for a category
   */
  getThreshold(category) {
    switch(category) {
      case 'sql': return this.slaThresholds.sql.threshold;
      case 'quote': return this.slaThresholds.quote.threshold;
      case 'api': return this.slaThresholds.api.threshold;
      case 'kafka': return this.slaThresholds.kafka.threshold;
      case 'redis': return this.slaThresholds.redis.threshold;
      case 'blob': return this.slaThresholds.blob.threshold;
      case 'jvm_cpu': return this.slaThresholds.jvm.cpu.threshold;
      case 'jvm_memory': return this.slaThresholds.jvm.memory.threshold;
      case 'sqlserver_cpu': return this.slaThresholds.sqlserver.cpu.threshold;
      case 'sqlserver_memory': return this.slaThresholds.sqlserver.memory.threshold;
      case 'overall': return this.slaThresholds.overall.threshold;
      case 'radar': return this.slaThresholds.radar.threshold;
      default: return 0;
    }
  }

  /**
   * Get top N worst outliers across all categories
   */
  getTopOutliers(outliers, n = 10) {
    const allOutliers = [];

    Object.keys(outliers).forEach(cat => {
      if (cat === 'summary') return;

      outliers[cat].forEach(outlier => {
        allOutliers.push({
          ...outlier,
          _category: cat
        });
      });
    });

    // Sort by duration/metric value descending
    allOutliers.sort((a, b) => {
      const aVal = a._duration || a._cpu || a._memory || 0;
      const bVal = b._duration || b._cpu || b._memory || 0;
      return bVal - aVal;
    });

    return allOutliers.slice(0, n);
  }
}

export default OutlierDetector;
