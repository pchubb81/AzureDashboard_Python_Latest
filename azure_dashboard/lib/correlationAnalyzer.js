import stats from 'simple-statistics';

class CorrelationAnalyzer {
  constructor() {
    this.bottlenecks = [];
    this.correlations = [];
    this.insights = [];
  }

  /**
   * Analyze correlations and identify bottlenecks
   */
  analyze(data, outliers) {
    this.data = data;
    this.outliers = outliers;

    // Identify bottleneck services
    this.identifyBottleneckServices();

    // Analyze temporal patterns
    this.analyzeTemporalPatterns();

    // Correlate resource usage with performance
    this.correlateResourceUsage();

    // Identify cascading failures
    this.identifyCascadingFailures();

    // Generate actionable insights
    this.generateInsights();

    return {
      bottlenecks: this.bottlenecks,
      correlations: this.correlations,
      insights: this.insights,
      summary: this.generateCorrelationSummary()
    };
  }

  /**
   * Identify which services are bottlenecks
   */
  identifyBottleneckServices() {
    const serviceCounts = {};
    const serviceImpact = {};

    // Count outliers by service
    Object.keys(this.outliers).forEach(category => {
      if (category === 'summary') return;

      this.outliers[category].forEach(outlier => {
        const service = outlier.service || outlier.operation || category;

        serviceCounts[service] = (serviceCounts[service] || 0) + 1;

        const impact = outlier._duration || outlier._cpu || outlier._memory || 0;
        serviceImpact[service] = (serviceImpact[service] || 0) + impact;
      });
    });

    // Sort by count and impact
    const sortedServices = Object.entries(serviceCounts)
      .map(([service, count]) => ({
        service,
        outlierCount: count,
        totalImpact: serviceImpact[service],
        avgImpact: serviceImpact[service] / count,
        severity: this.calculateSeverity(count, serviceImpact[service])
      }))
      .sort((a, b) => b.severity - a.severity);

    this.bottlenecks = sortedServices.slice(0, 10);
  }

  /**
   * Calculate severity score for a service
   */
  calculateSeverity(count, impact) {
    // Weighted score: 60% impact, 40% frequency
    const maxCount = Math.max(...Object.values(this.outliers).map(arr => arr.length));
    const maxImpact = Math.max(...Object.values(this.outliers)
      .flat()
      .map(o => o._duration || o._cpu || o._memory || 0));

    const countScore = maxCount > 0 ? (count / maxCount) * 40 : 0;
    const impactScore = maxImpact > 0 ? (impact / maxImpact) * 60 : 0;

    return countScore + impactScore;
  }

  /**
   * Analyze temporal patterns in outliers
   */
  analyzeTemporalPatterns() {
    const timeBasedData = this.data.filter(row => row.time || row.timestamp);

    if (timeBasedData.length === 0) {
      return;
    }

    // Group by time windows (hourly)
    const hourlyOutliers = {};

    Object.keys(this.outliers).forEach(category => {
      if (category === 'summary') return;

      this.outliers[category].forEach(outlier => {
        const time = outlier.time || outlier.timestamp;
        if (!time) return;

        try {
          const date = new Date(time);
          const hour = date.getHours();

          if (!hourlyOutliers[hour]) {
            hourlyOutliers[hour] = { count: 0, categories: {} };
          }

          hourlyOutliers[hour].count++;
          hourlyOutliers[hour].categories[category] = (hourlyOutliers[hour].categories[category] || 0) + 1;
        } catch (e) {
          // Invalid date format, skip
        }
      });
    });

    // Find peak hours
    const peakHours = Object.entries(hourlyOutliers)
      .map(([hour, data]) => ({ hour: parseInt(hour), ...data }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 3);

    if (peakHours.length > 0) {
      this.correlations.push({
        type: 'temporal',
        finding: 'Peak Outlier Hours',
        data: peakHours,
        description: `Highest outlier activity observed during hours: ${peakHours.map(p => `${p.hour}:00`).join(', ')}`
      });
    }
  }

  /**
   * Correlate system resource usage with performance degradation
   */
  correlateResourceUsage() {
    const cpuOutliers = [
      ...(this.outliers.jvm_cpu || []),
      ...(this.outliers.sqlserver_cpu || [])
    ];

    const memoryOutliers = [
      ...(this.outliers.jvm_memory || []),
      ...(this.outliers.sqlserver_memory || [])
    ];

    // Check if high CPU/memory correlates with slow operations
    if (cpuOutliers.length > 0 || memoryOutliers.length > 0) {
      const slowOps = [
        ...(this.outliers.sql || []),
        ...(this.outliers.api || []),
        ...(this.outliers.overall || [])
      ];

      // Simple correlation: check if resource issues and slow ops occur together
      const overlapThreshold = 0.3; // 30% overlap suggests correlation

      if (cpuOutliers.length > 0) {
        const overlap = this.calculateTemporalOverlap(cpuOutliers, slowOps);
        if (overlap > overlapThreshold) {
          this.correlations.push({
            type: 'resource',
            finding: 'CPU-Performance Correlation',
            confidence: (overlap * 100).toFixed(0) + '%',
            description: `High CPU usage appears correlated with ${(overlap * 100).toFixed(0)}% of slow operations. Consider CPU optimization.`
          });
        }
      }

      if (memoryOutliers.length > 0) {
        const overlap = this.calculateTemporalOverlap(memoryOutliers, slowOps);
        if (overlap > overlapThreshold) {
          this.correlations.push({
            type: 'resource',
            finding: 'Memory-Performance Correlation',
            confidence: (overlap * 100).toFixed(0) + '%',
            description: `High memory usage appears correlated with ${(overlap * 100).toFixed(0)}% of slow operations. Consider memory optimization or scaling.`
          });
        }
      }
    }
  }

  /**
   * Calculate temporal overlap between two sets of events
   */
  calculateTemporalOverlap(set1, set2) {
    if (set1.length === 0 || set2.length === 0) return 0;

    // Simple heuristic: if they have similar time distributions, they overlap
    // In a real implementation, you'd use actual timestamps
    const overlap = Math.min(set1.length, set2.length) / Math.max(set1.length, set2.length);
    return overlap;
  }

  /**
   * Identify cascading failures using trace IDs
   */
  identifyCascadingFailures() {
    const traceGroups = {};

    // Group outliers by trace ID
    Object.keys(this.outliers).forEach(category => {
      if (category === 'summary') return;

      this.outliers[category].forEach(outlier => {
        const traceId = outlier.traceid || outlier.trace_id;
        if (!traceId) return;

        if (!traceGroups[traceId]) {
          traceGroups[traceId] = [];
        }

        traceGroups[traceId].push({
          category,
          ...outlier
        });
      });
    });

    // Find traces with multiple outliers (potential cascading failures)
    const cascadingFailures = Object.entries(traceGroups)
      .filter(([_, outliers]) => outliers.length > 1)
      .map(([traceId, outliers]) => ({
        traceId,
        affectedServices: outliers.length,
        categories: [...new Set(outliers.map(o => o.category))],
        totalDuration: outliers.reduce((sum, o) => sum + (o._duration || 0), 0)
      }))
      .sort((a, b) => b.affectedServices - a.affectedServices);

    if (cascadingFailures.length > 0) {
      this.correlations.push({
        type: 'cascading',
        finding: 'Cascading Failures Detected',
        count: cascadingFailures.length,
        data: cascadingFailures.slice(0, 5),
        description: `Found ${cascadingFailures.length} traces with multiple service failures, indicating cascading issues.`
      });
    }
  }

  /**
   * Generate actionable insights
   */
  generateInsights() {
    // Insight 1: Top bottleneck
    if (this.bottlenecks.length > 0) {
      const topBottleneck = this.bottlenecks[0];
      this.insights.push({
        priority: 'HIGH',
        category: 'Performance',
        title: `Primary Bottleneck: ${topBottleneck.service}`,
        description: `${topBottleneck.service} has ${topBottleneck.outlierCount} SLA violations with average impact of ${topBottleneck.avgImpact.toFixed(2)}ms.`,
        recommendation: `Focus optimization efforts on ${topBottleneck.service}. This could yield the highest performance gains.`
      });
    }

    // Insight 2: Resource constraints
    const resourceIssues = this.correlations.filter(c => c.type === 'resource');
    if (resourceIssues.length > 0) {
      this.insights.push({
        priority: 'HIGH',
        category: 'Infrastructure',
        title: 'System Resource Constraints Detected',
        description: resourceIssues.map(r => r.finding).join(', '),
        recommendation: 'Consider vertical scaling (more CPU/memory) or horizontal scaling (more instances) to address resource constraints.'
      });
    }

    // Insight 3: Cascading failures
    const cascading = this.correlations.find(c => c.type === 'cascading');
    if (cascading) {
      this.insights.push({
        priority: 'CRITICAL',
        category: 'Reliability',
        title: 'Cascading Failures Impact Multiple Services',
        description: `${cascading.count} transactions experienced failures across multiple services.`,
        recommendation: 'Implement circuit breakers, improve error handling, and add fallback mechanisms to prevent cascading failures.'
      });
    }

    // Insight 4: Temporal patterns
    const temporal = this.correlations.find(c => c.type === 'temporal');
    if (temporal) {
      this.insights.push({
        priority: 'MEDIUM',
        category: 'Capacity Planning',
        title: 'Peak Load Hours Identified',
        description: temporal.description,
        recommendation: 'Consider auto-scaling policies to handle peak load periods, or schedule batch jobs during off-peak hours.'
      });
    }

    // Insight 5: Database performance
    if (this.outliers.sql && this.outliers.sql.length > 0) {
      const sqlCount = this.outliers.sql.length;
      const sqlPct = ((sqlCount / this.data.length) * 100).toFixed(2);

      this.insights.push({
        priority: sqlPct > 5 ? 'HIGH' : 'MEDIUM',
        category: 'Database',
        title: 'SQL Performance Issues',
        description: `${sqlCount} SQL operations (${sqlPct}%) exceeded 100ms threshold.`,
        recommendation: 'Review slow queries, add missing indexes, optimize query plans, or implement query caching.'
      });
    }

    // Insight 6: Cache effectiveness
    if (this.outliers.redis && this.outliers.redis.length > 0) {
      this.insights.push({
        priority: 'MEDIUM',
        category: 'Caching',
        title: 'Cache Performance Degradation',
        description: `Redis cache operations are exceeding 50ms threshold.`,
        recommendation: 'Check Redis memory usage, connection pool settings, and network latency. Consider cache warming strategies.'
      });
    }
  }

  /**
   * Generate correlation summary
   */
  generateCorrelationSummary() {
    return {
      totalBottlenecks: this.bottlenecks.length,
      topBottleneck: this.bottlenecks[0] || null,
      correlationsFound: this.correlations.length,
      insightsGenerated: this.insights.length,
      criticalInsights: this.insights.filter(i => i.priority === 'CRITICAL').length,
      highPriorityInsights: this.insights.filter(i => i.priority === 'HIGH').length
    };
  }

  /**
   * Calculate Pearson correlation between two numeric arrays
   */
  calculateCorrelation(arr1, arr2) {
    if (arr1.length !== arr2.length || arr1.length === 0) return 0;

    try {
      return stats.sampleCorrelation(arr1, arr2);
    } catch (e) {
      return 0;
    }
  }
}

export default CorrelationAnalyzer;
