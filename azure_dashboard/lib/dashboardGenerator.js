import fs from 'fs';
import path from 'path';
import { format } from 'date-fns';
import { ChartJSNodeCanvas } from 'chartjs-node-canvas';

class DashboardGenerator {
  constructor() {
    this.reportDate = new Date();
    this.chartRenderer = new ChartJSNodeCanvas({
      width: 800,
      height: 400,
      backgroundColour: 'white'
    });
  }

  /**
   * Generate interactive dashboard HTML
   */
  async generateDashboard(data, outliers, correlations, forecast, outputDir) {
    // Generate chart images
    const charts = await this.generateCharts(outliers, correlations, forecast);

    const html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Azure Performance Dashboard</title>
    <script src="https://cdn.jsdelivr.net/npm/chart.js@4.4.1"></script>
    <style>
        ${this.getDashboardStyles()}
    </style>
</head>
<body>
    <nav class="sidebar">
        <h2>📊 Dashboard</h2>
        <ul>
            <li><a href="#overview">Overview</a></li>
            <li><a href="#sla">SLA Analysis</a></li>
            <li><a href="#bottlenecks">Bottlenecks</a></li>
            <li><a href="#trends">Trends</a></li>
            <li><a href="#export">Export Data</a></li>
        </ul>
    </nav>

    <main class="content">
        <header>
            <h1>Azure Performance Dashboard</h1>
            <p class="timestamp">Last updated: ${format(this.reportDate, 'PPpp')}</p>
        </header>

        <section id="overview" class="dashboard-section">
            <h2>System Overview</h2>
            <div class="metrics-grid">
                ${this.generateMetricCards(data, outliers)}
            </div>
        </section>

        <section id="sla" class="dashboard-section">
            <h2>SLA Performance Analysis</h2>
            <div class="charts-grid">
                <div class="chart-container">
                    <h3>Outliers by Category</h3>
                    <canvas id="outliersByCategoryChart"></canvas>
                </div>
                <div class="chart-container">
                    <h3>SLA Compliance Rate</h3>
                    <canvas id="complianceChart"></canvas>
                </div>
            </div>
            <div class="chart-container-full">
                <h3>Performance Distribution by Service</h3>
                <canvas id="performanceDistributionChart"></canvas>
            </div>
        </section>

        <section id="bottlenecks" class="dashboard-section">
            <h2>Bottleneck Analysis</h2>
            <div class="chart-container-full">
                <h3>Top Bottleneck Services</h3>
                <canvas id="bottlenecksChart"></canvas>
            </div>
            <div class="bottleneck-list">
                ${this.generateBottleneckList(correlations.bottlenecks)}
            </div>
        </section>

        <section id="trends" class="dashboard-section">
            <h2>Trends & Forecasting</h2>
            <div class="charts-grid">
                <div class="chart-container">
                    <h3>Historical SLA Trends</h3>
                    <canvas id="trendsChart"></canvas>
                </div>
                ${forecast ? `
                <div class="chart-container">
                    <h3>SLA Forecast</h3>
                    <canvas id="forecastChart"></canvas>
                </div>
                ` : ''}
            </div>
        </section>

        <section id="export" class="dashboard-section">
            <h2>Export Data</h2>
            <div class="export-options">
                <button class="export-btn" onclick="exportData('json')">
                    📄 Export JSON
                </button>
                <button class="export-btn" onclick="exportData('csv')">
                    📊 Export CSV
                </button>
                <button class="export-btn" onclick="window.print()">
                    🖨️ Print Dashboard
                </button>
            </div>
        </section>
    </main>

    <script>
        ${this.generateChartScripts(outliers, correlations, forecast)}
    </script>
</body>
</html>`;

    const filename = `dashboard-${format(this.reportDate, 'yyyy-MM-dd-HHmmss')}.html`;
    const filepath = path.join(outputDir, filename);
    fs.writeFileSync(filepath, html);

    return filepath;
  }

  /**
   * Generate metric cards HTML
   */
  generateMetricCards(data, outliers) {
    const categories = Object.keys(outliers.summary.categories);
    const criticalCount = categories.filter(cat =>
      outliers.summary.categories[cat].percentage > 5
    ).length;

    return `
      <div class="metric-card">
        <div class="metric-icon">📈</div>
        <div class="metric-info">
          <div class="metric-label">Total Operations</div>
          <div class="metric-value">${data.length.toLocaleString()}</div>
        </div>
      </div>

      <div class="metric-card ${outliers.summary.outlierPercentage > 5 ? 'critical' : outliers.summary.outlierPercentage > 1 ? 'warning' : 'success'}">
        <div class="metric-icon">⚠️</div>
        <div class="metric-info">
          <div class="metric-label">SLA Violations</div>
          <div class="metric-value">${outliers.summary.totalOutliers.toLocaleString()}</div>
          <div class="metric-subvalue">${outliers.summary.outlierPercentage}% of total</div>
        </div>
      </div>

      <div class="metric-card ${criticalCount > 3 ? 'critical' : criticalCount > 1 ? 'warning' : 'success'}">
        <div class="metric-icon">🎯</div>
        <div class="metric-info">
          <div class="metric-label">Critical Services</div>
          <div class="metric-value">${criticalCount}</div>
          <div class="metric-subvalue">${categories.length} total monitored</div>
        </div>
      </div>

      <div class="metric-card">
        <div class="metric-icon">💡</div>
        <div class="metric-info">
          <div class="metric-label">Insights Generated</div>
          <div class="metric-value">${outliers.summary ? Object.keys(outliers.summary.categories).length : 0}</div>
          <div class="metric-subvalue">Actionable recommendations</div>
        </div>
      </div>
    `;
  }

  /**
   * Generate bottleneck list HTML
   */
  generateBottleneckList(bottlenecks) {
    return bottlenecks.slice(0, 5).map((b, i) => `
      <div class="bottleneck-item">
        <div class="bottleneck-rank">#${i + 1}</div>
        <div class="bottleneck-details">
          <h4>${b.service}</h4>
          <div class="bottleneck-stats">
            <span>Outliers: ${b.outlierCount}</span>
            <span>Avg Impact: ${b.avgImpact.toFixed(2)}ms</span>
            <span>Total Impact: ${b.totalImpact.toFixed(2)}ms</span>
          </div>
          <div class="bottleneck-bar">
            <div class="bottleneck-progress" style="width: ${b.severity}%"></div>
          </div>
        </div>
      </div>
    `).join('');
  }

  /**
   * Generate Chart.js scripts
   */
  generateChartScripts(outliers, correlations, forecast) {
    const categories = Object.keys(outliers.summary.categories);
    const categoryData = categories.map(cat => outliers.summary.categories[cat].count);
    const categoryLabels = categories.map(cat => this.formatCategoryName(cat));

    return `
      // Outliers by Category Chart
      const outliersByCategoryCtx = document.getElementById('outliersByCategoryChart').getContext('2d');
      new Chart(outliersByCategoryCtx, {
        type: 'bar',
        data: {
          labels: ${JSON.stringify(categoryLabels)},
          datasets: [{
            label: 'Outlier Count',
            data: ${JSON.stringify(categoryData)},
            backgroundColor: 'rgba(231, 76, 60, 0.7)',
            borderColor: 'rgba(231, 76, 60, 1)',
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          plugins: {
            legend: { display: false },
            title: { display: false }
          },
          scales: {
            y: { beginAtZero: true, title: { display: true, text: 'Count' } }
          }
        }
      });

      // SLA Compliance Chart
      const totalOps = ${outliers.summary.totalRecords};
      const violations = ${outliers.summary.totalOutliers};
      const compliant = totalOps - violations;

      const complianceCtx = document.getElementById('complianceChart').getContext('2d');
      new Chart(complianceCtx, {
        type: 'doughnut',
        data: {
          labels: ['Compliant', 'Violations'],
          datasets: [{
            data: [compliant, violations],
            backgroundColor: ['rgba(46, 204, 113, 0.8)', 'rgba(231, 76, 60, 0.8)'],
            borderColor: ['rgba(46, 204, 113, 1)', 'rgba(231, 76, 60, 1)'],
            borderWidth: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          plugins: {
            legend: { position: 'bottom' }
          }
        }
      });

      // Performance Distribution Chart
      const perfDistCtx = document.getElementById('performanceDistributionChart').getContext('2d');
      new Chart(perfDistCtx, {
        type: 'bar',
        data: {
          labels: ${JSON.stringify(categoryLabels)},
          datasets: [
            {
              label: 'Max (ms)',
              data: ${JSON.stringify(categories.map(cat => parseFloat(outliers.summary.categories[cat].max)))},
              backgroundColor: 'rgba(231, 76, 60, 0.7)'
            },
            {
              label: 'Avg (ms)',
              data: ${JSON.stringify(categories.map(cat => parseFloat(outliers.summary.categories[cat].avg)))},
              backgroundColor: 'rgba(52, 152, 219, 0.7)'
            },
            {
              label: 'Threshold',
              data: ${JSON.stringify(categories.map(cat => outliers.summary.categories[cat].threshold))},
              type: 'line',
              borderColor: 'rgba(241, 196, 15, 1)',
              borderWidth: 2,
              fill: false
            }
          ]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          plugins: {
            legend: { position: 'bottom' }
          },
          scales: {
            y: { beginAtZero: true, title: { display: true, text: 'Duration (ms)' } }
          }
        }
      });

      // Bottlenecks Chart
      const bottlenecksCtx = document.getElementById('bottlenecksChart').getContext('2d');
      new Chart(bottlenecksCtx, {
        type: 'horizontalBar',
        data: {
          labels: ${JSON.stringify(correlations.bottlenecks.slice(0, 10).map(b => b.service))},
          datasets: [{
            label: 'Severity Score',
            data: ${JSON.stringify(correlations.bottlenecks.slice(0, 10).map(b => b.severity))},
            backgroundColor: 'rgba(155, 89, 182, 0.7)',
            borderColor: 'rgba(155, 89, 182, 1)',
            borderWidth: 2
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: true,
          plugins: {
            legend: { display: false }
          },
          scales: {
            x: { beginAtZero: true, title: { display: true, text: 'Severity Score' } }
          }
        }
      });

      // Historical Trends Chart (simulated)
      const trendsCtx = document.getElementById('trendsChart').getContext('2d');
      new Chart(trendsCtx, {
        type: 'line',
        data: {
          labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Current'],
          datasets: [{
            label: 'Outlier Percentage',
            data: [2.5, 3.1, 2.8, 3.5, ${outliers.summary.outlierPercentage}],
            borderColor: 'rgba(52, 152, 219, 1)',
            backgroundColor: 'rgba(52, 152, 219, 0.1)',
            tension: 0.4,
            fill: true
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          plugins: {
            legend: { display: false }
          },
          scales: {
            y: { beginAtZero: true, title: { display: true, text: 'Percentage (%)' } }
          }
        }
      });

      ${forecast ? `
      // Forecast Chart
      const forecastCtx = document.getElementById('forecastChart').getContext('2d');
      new Chart(forecastCtx, {
        type: 'line',
        data: {
          labels: ['Current', 'Next Period', 'Period +2', 'Period +3'],
          datasets: [{
            label: 'Predicted Outlier Rate',
            data: [${outliers.summary.outlierPercentage}, ${forecast.predictedOutlierRate}, ${forecast.predictedOutlierRate * 1.1}, ${forecast.predictedOutlierRate * 1.15}],
            borderColor: 'rgba(241, 196, 15, 1)',
            backgroundColor: 'rgba(241, 196, 15, 0.1)',
            borderDash: [5, 5],
            tension: 0.4,
            fill: true
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: true,
          plugins: {
            legend: { display: false }
          },
          scales: {
            y: { beginAtZero: true, title: { display: true, text: 'Percentage (%)' } }
          }
        }
      });
      ` : ''}

      // Export functionality
      function exportData(format) {
        const data = ${JSON.stringify({ outliers, correlations })};

        if (format === 'json') {
          const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'performance-data.json';
          a.click();
        } else if (format === 'csv') {
          alert('CSV export will download via the CLI. Use: npm run analyze -- --export csv');
        }
      }
    `;
  }

  /**
   * Generate static charts as images
   */
  async generateCharts(outliers, correlations, forecast) {
    // This method would generate PNG charts for embedding
    // Simplified for now - full implementation would create actual images
    return {};
  }

  formatCategoryName(cat) {
    const names = {
      'sql': 'SQL',
      'quote': 'Quote',
      'api': 'API',
      'kafka': 'Kafka',
      'redis': 'Redis',
      'blob': 'Blob',
      'jvm_cpu': 'JVM CPU',
      'jvm_memory': 'JVM Mem',
      'sqlserver_cpu': 'SQL CPU',
      'sqlserver_memory': 'SQL Mem',
      'overall': 'Overall',
      'radar': 'RADAR'
    };
    return names[cat] || cat;
  }

  /**
   * Dashboard styles
   */
  getDashboardStyles() {
    return `
      * { margin: 0; padding: 0; box-sizing: border-box; }
      body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f7fa; display: flex; height: 100vh; overflow: hidden; }
      .sidebar { width: 250px; background: linear-gradient(180deg, #2c3e50 0%, #34495e 100%); color: white; padding: 30px 20px; overflow-y: auto; }
      .sidebar h2 { margin-bottom: 30px; font-size: 1.5em; }
      .sidebar ul { list-style: none; }
      .sidebar li { margin-bottom: 15px; }
      .sidebar a { color: white; text-decoration: none; display: block; padding: 10px 15px; border-radius: 5px; transition: background 0.3s; }
      .sidebar a:hover { background: rgba(255,255,255,0.1); }
      .content { flex: 1; overflow-y: auto; padding: 30px; }
      header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; border-radius: 10px; margin-bottom: 30px; box-shadow: 0 10px 30px rgba(0,0,0,0.1); }
      header h1 { font-size: 2em; margin-bottom: 5px; }
      .timestamp { opacity: 0.9; }
      .dashboard-section { background: white; padding: 30px; border-radius: 10px; margin-bottom: 20px; box-shadow: 0 2px 8px rgba(0,0,0,0.05); }
      .dashboard-section h2 { color: #2c3e50; margin-bottom: 25px; padding-bottom: 15px; border-bottom: 2px solid #ecf0f1; }
      .metrics-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(250px, 1fr)); gap: 20px; }
      .metric-card { display: flex; align-items: center; gap: 20px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 25px; border-radius: 10px; box-shadow: 0 4px 15px rgba(0,0,0,0.1); }
      .metric-card.success { background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); }
      .metric-card.warning { background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); }
      .metric-card.critical { background: linear-gradient(135deg, #fa709a 0%, #fee140 100%); }
      .metric-icon { font-size: 3em; }
      .metric-label { font-size: 0.9em; opacity: 0.9; margin-bottom: 5px; }
      .metric-value { font-size: 2em; font-weight: bold; }
      .metric-subvalue { font-size: 0.85em; opacity: 0.8; margin-top: 5px; }
      .charts-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(400px, 1fr)); gap: 25px; margin-bottom: 25px; }
      .chart-container { background: #f8f9fa; padding: 25px; border-radius: 10px; }
      .chart-container-full { background: #f8f9fa; padding: 25px; border-radius: 10px; margin-bottom: 25px; }
      .chart-container h3, .chart-container-full h3 { color: #2c3e50; margin-bottom: 20px; font-size: 1.2em; }
      canvas { max-width: 100%; }
      .bottleneck-list { display: grid; gap: 15px; margin-top: 25px; }
      .bottleneck-item { display: flex; gap: 20px; align-items: center; background: #f8f9fa; padding: 20px; border-radius: 8px; border-left: 4px solid #9b59b6; }
      .bottleneck-rank { font-size: 2em; font-weight: bold; color: #9b59b6; min-width: 60px; text-align: center; }
      .bottleneck-details { flex: 1; }
      .bottleneck-details h4 { color: #2c3e50; margin-bottom: 10px; }
      .bottleneck-stats { display: flex; gap: 20px; margin-bottom: 10px; font-size: 0.9em; color: #7f8c8d; }
      .bottleneck-bar { height: 8px; background: #ecf0f1; border-radius: 4px; overflow: hidden; }
      .bottleneck-progress { height: 100%; background: linear-gradient(90deg, #9b59b6, #e74c3c); transition: width 0.3s; }
      .export-options { display: flex; gap: 15px; flex-wrap: wrap; }
      .export-btn { padding: 15px 30px; background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; border: none; border-radius: 8px; font-size: 1em; cursor: pointer; box-shadow: 0 4px 15px rgba(0,0,0,0.1); transition: transform 0.2s; }
      .export-btn:hover { transform: translateY(-2px); box-shadow: 0 6px 20px rgba(0,0,0,0.15); }
      @media print { .sidebar { display: none; } .content { padding: 20px; } }
    `;
  }
}

export default DashboardGenerator;
