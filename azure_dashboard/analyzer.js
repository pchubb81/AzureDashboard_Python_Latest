#!/usr/bin/env node

import { program } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import Table from 'cli-table3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

import DataParser from './lib/dataParser.js';
import OutlierDetector from './lib/outlierDetector.js';
import CorrelationAnalyzer from './lib/correlationAnalyzer.js';
import ReportGenerator from './lib/reportGenerator.js';
import DashboardGenerator from './lib/dashboardGenerator.js';
import ExportUtils from './lib/exportUtils.js';
import ForecastingEngine from './lib/forecastingEngine.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

class PerformanceAnalyzer {
  constructor() {
    this.configPath = path.join(__dirname, 'config', 'sla-thresholds.json');
    this.outputDir = path.join(__dirname, 'output');

    // Ensure output directory exists
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true });
    }

    this.dataParser = new DataParser(this.configPath);
    this.outlierDetector = new OutlierDetector(this.configPath);
    this.correlationAnalyzer = new CorrelationAnalyzer();
    this.reportGenerator = new ReportGenerator();
    this.dashboardGenerator = new DashboardGenerator();
    this.exportUtils = new ExportUtils();
    this.forecastingEngine = new ForecastingEngine();
  }

  /**
   * Main analysis workflow
   */
  async analyze(dataPath, options = {}) {
    console.log(chalk.bold.cyan('\n🔍 Azure Performance Analyzer\n'));

    try {
      // Step 1: Parse Data
      const spinner1 = ora('Parsing CSV/Excel files...').start();
      const parseResult = await this.parseData(dataPath);
      spinner1.succeed(`Parsed ${chalk.green(parseResult.data.length)} records from ${chalk.green(parseResult.metadata.filesProcessed)} files`);

      // Step 2: Detect Outliers
      const spinner2 = ora('Detecting SLA outliers...').start();
      const outliers = this.outlierDetector.detectOutliers(parseResult.data);
      spinner2.succeed(`Found ${chalk.red(outliers.summary.totalOutliers)} SLA violations (${chalk.yellow(outliers.summary.outlierPercentage + '%')})`);

      // Step 3: Correlation Analysis
      const spinner3 = ora('Analyzing correlations and bottlenecks...').start();
      const correlations = this.correlationAnalyzer.analyze(parseResult.data, outliers);
      spinner3.succeed(`Identified ${chalk.red(correlations.bottlenecks.length)} bottleneck services and ${chalk.cyan(correlations.insights.length)} insights`);

      // Step 4: Forecasting
      const spinner4 = ora('Generating SLA forecast...').start();
      const forecast = this.forecastingEngine.forecast(parseResult.data, outliers);
      spinner4.succeed(`Forecast complete - trend: ${chalk.yellow(forecast.trend)} (${forecast.confidence}% confidence)`);

      // Display summary
      this.displaySummary(outliers, correlations, forecast);

      // Generate outputs based on options
      const outputs = {};

      if (options.report || options.all) {
        const spinner5 = ora('Generating HTML reports...').start();
        outputs.technicalReport = this.reportGenerator.generateTechnicalReport(
          parseResult.data, outliers, correlations, forecast, this.outputDir
        );
        outputs.executiveReport = this.reportGenerator.generateExecutiveReport(
          parseResult.data, outliers, correlations, this.outputDir
        );
        spinner5.succeed('HTML reports generated');
      }

      if (options.dashboard || options.all) {
        const spinner6 = ora('Generating interactive dashboard...').start();
        outputs.dashboard = await this.dashboardGenerator.generateDashboard(
          parseResult.data, outliers, correlations, forecast, this.outputDir
        );
        spinner6.succeed('Dashboard generated');
      }

      if (options.export || options.all) {
        const spinner7 = ora('Exporting data...').start();
        const exports = this.exportUtils.exportAll(
          parseResult.data, outliers, correlations, forecast, this.outputDir
        );
        outputs.exports = exports;

        // Also create summary text file
        outputs.summary = this.exportUtils.createSummaryFile(
          parseResult.data, outliers, correlations, this.outputDir
        );
        spinner7.succeed('Data exported');
      }

      // Display output files
      this.displayOutputFiles(outputs);

      return {
        data: parseResult.data,
        outliers,
        correlations,
        forecast,
        outputs
      };

    } catch (error) {
      console.error(chalk.red('\n❌ Error during analysis:'), error.message);
      throw error;
    }
  }

  /**
   * Parse data from path (file or directory)
   */
  async parseData(dataPath) {
    const stats = fs.statSync(dataPath);

    if (stats.isDirectory()) {
      return await this.dataParser.parseDirectory(dataPath);
    } else {
      const ext = path.extname(dataPath).toLowerCase();
      let data = [];

      if (ext === '.csv') {
        data = await this.dataParser.parseCSV(dataPath);
      } else if (ext === '.xlsx' || ext === '.xls') {
        data = this.dataParser.parseExcel(dataPath);
      } else {
        throw new Error(`Unsupported file type: ${ext}`);
      }

      return {
        data,
        metadata: {
          filesProcessed: 1,
          totalRecords: data.length,
          filesList: [{ name: path.basename(dataPath), records: data.length, type: ext }]
        }
      };
    }
  }

  /**
   * Display summary in terminal
   */
  displaySummary(outliers, correlations, forecast) {
    console.log(chalk.bold('\n📊 Analysis Summary\n'));

    // Outliers table
    const outlierTable = new Table({
      head: [chalk.cyan('Category'), chalk.cyan('Count'), chalk.cyan('Percentage'), chalk.cyan('Max'), chalk.cyan('Avg')],
      colWidths: [25, 10, 12, 15, 15]
    });

    Object.keys(outliers.summary.categories).forEach(cat => {
      const c = outliers.summary.categories[cat];
      outlierTable.push([
        this.formatCategoryName(cat),
        chalk.red(c.count),
        chalk.yellow(c.percentage + '%'),
        c.max + this.getUnit(cat),
        c.avg + this.getUnit(cat)
      ]);
    });

    console.log(outlierTable.toString());

    // Top bottlenecks
    console.log(chalk.bold('\n🎯 Top 5 Bottleneck Services\n'));
    const bottleneckTable = new Table({
      head: [chalk.cyan('Rank'), chalk.cyan('Service'), chalk.cyan('Violations'), chalk.cyan('Avg Impact')],
      colWidths: [8, 35, 15, 15]
    });

    correlations.bottlenecks.slice(0, 5).forEach((b, i) => {
      bottleneckTable.push([
        chalk.yellow(i + 1),
        b.service,
        chalk.red(b.outlierCount),
        b.avgImpact.toFixed(2) + 'ms'
      ]);
    });

    console.log(bottleneckTable.toString());

    // Critical insights
    const criticalInsights = correlations.insights.filter(i => i.priority === 'CRITICAL');
    if (criticalInsights.length > 0) {
      console.log(chalk.bold.red('\n🚨 Critical Insights\n'));
      criticalInsights.forEach((insight, i) => {
        console.log(chalk.red(`${i + 1}. ${insight.title}`));
        console.log(chalk.gray(`   ${insight.description}`));
        console.log(chalk.green(`   → ${insight.recommendation}\n`));
      });
    }

    // Forecast summary
    console.log(chalk.bold('\n📈 SLA Forecast\n'));
    console.log(`Current Outlier Rate: ${chalk.yellow(forecast.currentOutlierRate + '%')}`);
    console.log(`Predicted Next Period: ${chalk.yellow(forecast.predictedOutlierRate + '%')}`);
    console.log(`Trend: ${chalk.cyan(forecast.trend)} (${forecast.trendStrength}% strength)`);
    console.log(`Confidence: ${chalk.green(forecast.confidence + '%')}`);
  }

  /**
   * Display output files
   */
  displayOutputFiles(outputs) {
    console.log(chalk.bold('\n📁 Generated Files\n'));

    if (outputs.technicalReport) {
      console.log(chalk.green('✓') + ' Technical Report: ' + chalk.cyan(path.basename(outputs.technicalReport)));
    }
    if (outputs.executiveReport) {
      console.log(chalk.green('✓') + ' Executive Summary: ' + chalk.cyan(path.basename(outputs.executiveReport)));
    }
    if (outputs.dashboard) {
      console.log(chalk.green('✓') + ' Dashboard: ' + chalk.cyan(path.basename(outputs.dashboard)));
    }
    if (outputs.summary) {
      console.log(chalk.green('✓') + ' Text Summary: ' + chalk.cyan(path.basename(outputs.summary)));
    }
    if (outputs.exports) {
      if (outputs.exports.json) {
        console.log(chalk.green('✓') + ' JSON Export: ' + chalk.cyan(path.basename(outputs.exports.json)));
      }
      if (outputs.exports.outliersCsv) {
        console.log(chalk.green('✓') + ' Outliers CSV: ' + chalk.cyan(path.basename(outputs.exports.outliersCsv)));
      }
      if (outputs.exports.bottlenecksCsv) {
        console.log(chalk.green('✓') + ' Bottlenecks CSV: ' + chalk.cyan(path.basename(outputs.exports.bottlenecksCsv)));
      }
      if (outputs.exports.insightsCsv) {
        console.log(chalk.green('✓') + ' Insights CSV: ' + chalk.cyan(path.basename(outputs.exports.insightsCsv)));
      }
    }

    console.log(chalk.gray(`\nAll files saved to: ${this.outputDir}\n`));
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

  getUnit(cat) {
    return cat.includes('cpu') || cat.includes('memory') ? '%' : 'ms';
  }
}

// CLI Configuration
program
  .name('azure-performance-analyzer')
  .description('Specialized server observability and performance analyzer for Azure services')
  .version('1.0.0');

program
  .argument('<data-path>', 'Path to CSV/Excel file or directory containing data files')
  .option('-r, --report', 'Generate HTML reports (Technical + Executive)')
  .option('-d, --dashboard', 'Generate interactive dashboard')
  .option('-e, --export', 'Export data to JSON/CSV')
  .option('-a, --all', 'Generate all outputs (reports, dashboard, exports)')
  .option('-o, --output <dir>', 'Output directory (default: ./output)')
  .action(async (dataPath, options) => {
    try {
      const analyzer = new PerformanceAnalyzer();

      // Override output directory if specified
      if (options.output) {
        analyzer.outputDir = options.output;
        if (!fs.existsSync(analyzer.outputDir)) {
          fs.mkdirSync(analyzer.outputDir, { recursive: true });
        }
      }

      // If no specific options, default to all
      if (!options.report && !options.dashboard && !options.export) {
        options.all = true;
      }

      await analyzer.analyze(dataPath, options);

      console.log(chalk.bold.green('\n✅ Analysis complete!\n'));

    } catch (error) {
      console.error(chalk.red('\n❌ Analysis failed:'), error.message);
      process.exit(1);
    }
  });

// Additional commands
program
  .command('config')
  .description('Display current SLA threshold configuration')
  .action(() => {
    const configPath = path.join(__dirname, 'config', 'sla-thresholds.json');
    const config = JSON.parse(fs.readFileSync(configPath, 'utf8'));

    console.log(chalk.bold.cyan('\n📋 SLA Threshold Configuration\n'));

    const table = new Table({
      head: [chalk.cyan('Service'), chalk.cyan('Threshold'), chalk.cyan('Description')],
      colWidths: [20, 15, 50]
    });

    Object.entries(config.slaThresholds).forEach(([key, value]) => {
      if (typeof value === 'object' && value.threshold) {
        table.push([key, `${value.threshold} ${value.unit}`, value.description]);
      } else if (typeof value === 'object' && value.cpu) {
        table.push([`${key} (CPU)`, `${value.cpu.threshold} ${value.cpu.unit}`, value.cpu.description]);
        table.push([`${key} (Memory)`, `${value.memory.threshold} ${value.memory.unit}`, value.memory.description]);
      }
    });

    console.log(table.toString());
    console.log(chalk.gray(`\nConfig file: ${configPath}\n`));
  });

program
  .command('example')
  .description('Display example usage')
  .action(() => {
    console.log(chalk.bold.cyan('\n📚 Example Usage\n'));
    console.log(chalk.yellow('# Analyze a single CSV file with all outputs'));
    console.log(chalk.gray('$ node analyzer.js data/performance.csv --all\n'));

    console.log(chalk.yellow('# Analyze a directory of files'));
    console.log(chalk.gray('$ node analyzer.js data/ --all\n'));

    console.log(chalk.yellow('# Generate only reports'));
    console.log(chalk.gray('$ node analyzer.js data/ --report\n'));

    console.log(chalk.yellow('# Generate only dashboard'));
    console.log(chalk.gray('$ node analyzer.js data/ --dashboard\n'));

    console.log(chalk.yellow('# Export data only'));
    console.log(chalk.gray('$ node analyzer.js data/ --export\n'));

    console.log(chalk.yellow('# Custom output directory'));
    console.log(chalk.gray('$ node analyzer.js data/ --all --output ./my-reports\n'));

    console.log(chalk.yellow('# Using npm scripts'));
    console.log(chalk.gray('$ npm run analyze data/\n'));
  });

program.parse();
