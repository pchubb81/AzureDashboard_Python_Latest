import fs from 'fs';
import path from 'path';
import { Parser } from 'json2csv';
import { format } from 'date-fns';

class ExportUtils {
  /**
   * Export outliers to JSON
   */
  exportToJSON(data, outliers, correlations, forecast, outputDir) {
    const exportData = {
      metadata: {
        generatedAt: new Date().toISOString(),
        totalRecords: data.length,
        totalOutliers: outliers.summary.totalOutliers,
        outlierPercentage: outliers.summary.outlierPercentage
      },
      outliers: {
        summary: outliers.summary,
        details: this.flattenOutliers(outliers)
      },
      correlations: {
        bottlenecks: correlations.bottlenecks,
        correlations: correlations.correlations,
        insights: correlations.insights
      },
      forecast: forecast || null
    };

    const filename = `performance-analysis-${format(new Date(), 'yyyy-MM-dd-HHmmss')}.json`;
    const filepath = path.join(outputDir, filename);

    fs.writeFileSync(filepath, JSON.stringify(exportData, null, 2));

    return filepath;
  }

  /**
   * Export outliers to CSV
   */
  exportToCSV(outliers, outputDir) {
    const flatOutliers = this.flattenOutliers(outliers);

    if (flatOutliers.length === 0) {
      console.log('No outliers to export');
      return null;
    }

    try {
      const parser = new Parser({
        fields: [
          { label: 'Category', value: '_category' },
          { label: 'Service', value: 'service' },
          { label: 'Operation', value: 'operation' },
          { label: 'Duration (ms)', value: '_duration' },
          { label: 'CPU (%)', value: '_cpu' },
          { label: 'Memory (%)', value: '_memory' },
          { label: 'Trace ID', value: 'traceid' },
          { label: 'Operation ID', value: 'operationid' },
          { label: 'Time', value: 'time' },
          { label: 'Status', value: 'status' },
          { label: 'Source File', value: '_sourceFile' }
        ]
      });

      const csv = parser.parse(flatOutliers);

      const filename = `outliers-export-${format(new Date(), 'yyyy-MM-dd-HHmmss')}.csv`;
      const filepath = path.join(outputDir, filename);

      fs.writeFileSync(filepath, csv);

      return filepath;
    } catch (err) {
      console.error('Error generating CSV:', err);
      return null;
    }
  }

  /**
   * Export bottlenecks to CSV
   */
  exportBottlenecksToCSV(bottlenecks, outputDir) {
    if (bottlenecks.length === 0) {
      console.log('No bottlenecks to export');
      return null;
    }

    try {
      const parser = new Parser({
        fields: [
          { label: 'Rank', value: 'rank' },
          { label: 'Service', value: 'service' },
          { label: 'Outlier Count', value: 'outlierCount' },
          { label: 'Total Impact (ms)', value: 'totalImpact' },
          { label: 'Average Impact (ms)', value: 'avgImpact' },
          { label: 'Severity Score', value: 'severity' }
        ]
      });

      const rankedBottlenecks = bottlenecks.map((b, i) => ({
        rank: i + 1,
        ...b
      }));

      const csv = parser.parse(rankedBottlenecks);

      const filename = `bottlenecks-${format(new Date(), 'yyyy-MM-dd-HHmmss')}.csv`;
      const filepath = path.join(outputDir, filename);

      fs.writeFileSync(filepath, csv);

      return filepath;
    } catch (err) {
      console.error('Error generating bottlenecks CSV:', err);
      return null;
    }
  }

  /**
   * Export insights to CSV
   */
  exportInsightsToCSV(insights, outputDir) {
    if (insights.length === 0) {
      console.log('No insights to export');
      return null;
    }

    try {
      const parser = new Parser({
        fields: [
          { label: 'Priority', value: 'priority' },
          { label: 'Category', value: 'category' },
          { label: 'Title', value: 'title' },
          { label: 'Description', value: 'description' },
          { label: 'Recommendation', value: 'recommendation' }
        ]
      });

      const csv = parser.parse(insights);

      const filename = `insights-${format(new Date(), 'yyyy-MM-dd-HHmmss')}.csv`;
      const filepath = path.join(outputDir, filename);

      fs.writeFileSync(filepath, csv);

      return filepath;
    } catch (err) {
      console.error('Error generating insights CSV:', err);
      return null;
    }
  }

  /**
   * Export all data in multiple formats
   */
  exportAll(data, outliers, correlations, forecast, outputDir) {
    const exports = {
      json: null,
      outliersCsv: null,
      bottlenecksCsv: null,
      insightsCsv: null
    };

    try {
      exports.json = this.exportToJSON(data, outliers, correlations, forecast, outputDir);
      exports.outliersCsv = this.exportToCSV(outliers, outputDir);
      exports.bottlenecksCsv = this.exportBottlenecksToCSV(correlations.bottlenecks, outputDir);
      exports.insightsCsv = this.exportInsightsToCSV(correlations.insights, outputDir);
    } catch (err) {
      console.error('Error during export:', err);
    }

    return exports;
  }

  /**
   * Flatten outliers for CSV export
   */
  flattenOutliers(outliers) {
    const flat = [];

    Object.keys(outliers).forEach(category => {
      if (category === 'summary') return;

      outliers[category].forEach(outlier => {
        flat.push({
          _category: category,
          service: outlier.service || '',
          operation: outlier.operation || '',
          _duration: outlier._duration || '',
          _cpu: outlier._cpu || '',
          _memory: outlier._memory || '',
          traceid: outlier.traceid || '',
          operationid: outlier.operationid || '',
          time: outlier.time || outlier.timestamp || '',
          status: outlier.status || '',
          _sourceFile: outlier._sourceFile || ''
        });
      });
    });

    return flat;
  }

  /**
   * Create a summary text file
   */
  createSummaryFile(data, outliers, correlations, outputDir) {
    const summary = `
AZURE PERFORMANCE ANALYSIS SUMMARY
=====================================
Generated: ${format(new Date(), 'PPpp')}

OVERVIEW
--------
Total Operations Analyzed: ${data.length.toLocaleString()}
Total SLA Violations: ${outliers.summary.totalOutliers.toLocaleString()}
Violation Rate: ${outliers.summary.outlierPercentage}%

SLA VIOLATIONS BY CATEGORY
---------------------------
${Object.keys(outliers.summary.categories).map(cat => {
  const c = outliers.summary.categories[cat];
  return `${this.formatCategoryName(cat).padEnd(25)}: ${c.count.toString().padStart(5)} (${c.percentage}%)`;
}).join('\n')}

TOP BOTTLENECK SERVICES
-----------------------
${correlations.bottlenecks.slice(0, 5).map((b, i) =>
  `${(i + 1)}. ${b.service.padEnd(30)} - ${b.outlierCount} violations, ${b.avgImpact.toFixed(2)}ms avg`
).join('\n')}

CRITICAL INSIGHTS
-----------------
${correlations.insights.filter(i => i.priority === 'CRITICAL').map((insight, i) =>
  `${i + 1}. ${insight.title}\n   ${insight.description}\n   Action: ${insight.recommendation}`
).join('\n\n')}

HIGH PRIORITY ITEMS
-------------------
${correlations.insights.filter(i => i.priority === 'HIGH').map((insight, i) =>
  `${i + 1}. ${insight.title}\n   ${insight.description}`
).join('\n\n')}
`;

    const filename = `summary-${format(new Date(), 'yyyy-MM-dd-HHmmss')}.txt`;
    const filepath = path.join(outputDir, filename);

    fs.writeFileSync(filepath, summary);

    return filepath;
  }

  formatCategoryName(cat) {
    const names = {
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
    };
    return names[cat] || cat;
  }
}

export default ExportUtils;
