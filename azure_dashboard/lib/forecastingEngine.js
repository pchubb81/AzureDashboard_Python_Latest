import stats from 'simple-statistics';

class ForecastingEngine {
  constructor() {
    this.historicalData = [];
  }

  /**
   * Generate SLA forecast based on historical trends
   */
  forecast(data, outliers) {
    // Calculate current metrics
    const currentOutlierRate = parseFloat(outliers.summary.outlierPercentage);

    // Simulate historical data (in production, this would load from a database)
    const historical = this.generateHistoricalTrend(currentOutlierRate);

    // Calculate trend
    const trend = this.calculateTrend(historical);

    // Predict future values
    const prediction = this.predictNextPeriod(historical, trend);

    // Calculate confidence
    const confidence = this.calculateConfidence(historical);

    // Generate recommendations
    const recommendations = this.generateRecommendations(trend, prediction, currentOutlierRate);

    return {
      currentOutlierRate,
      predictedOutlierRate: prediction.toFixed(2),
      trend: trend.direction,
      trendStrength: trend.strength,
      confidence: confidence.toFixed(0),
      predictions: {
        nextPeriod: prediction.toFixed(2),
        twoPeriodsAhead: this.predictNextPeriod(
          [...historical, prediction],
          trend
        ).toFixed(2),
        threePeriodsAhead: this.predictNextPeriod(
          [...historical, prediction, this.predictNextPeriod([...historical, prediction], trend)],
          trend
        ).toFixed(2)
      },
      historicalData: historical,
      recommendations,
      categoryForecasts: this.forecastByCategory(outliers)
    };
  }

  /**
   * Generate historical trend data (simulated)
   * In production, this would query historical data from a database
   */
  generateHistoricalTrend(currentRate) {
    // Simulate 10 periods of historical data with some variance
    const periods = 10;
    const data = [];
    const baseRate = currentRate;

    for (let i = 0; i < periods; i++) {
      // Add some realistic variance
      const variance = (Math.random() - 0.5) * (baseRate * 0.3);
      const value = Math.max(0, baseRate + variance - (i * 0.1)); // Slight improvement over time
      data.push(parseFloat(value.toFixed(2)));
    }

    // Add current rate as the latest data point
    data.push(currentRate);

    return data;
  }

  /**
   * Calculate trend direction and strength
   */
  calculateTrend(data) {
    if (data.length < 2) {
      return { direction: 'stable', strength: 0, slope: 0 };
    }

    // Calculate linear regression
    const indices = data.map((_, i) => i);

    try {
      const regression = stats.linearRegression([
        indices.map((x, i) => [x, data[i]])
      ]);

      const slope = regression.m;
      const strength = Math.abs(slope);

      let direction = 'stable';
      if (slope > 0.1) direction = 'increasing';
      else if (slope < -0.1) direction = 'decreasing';

      return {
        direction,
        strength: strength.toFixed(2),
        slope: slope.toFixed(4)
      };
    } catch (e) {
      // Fallback to simple comparison
      const recent = data.slice(-3).reduce((a, b) => a + b, 0) / 3;
      const older = data.slice(0, 3).reduce((a, b) => a + b, 0) / 3;

      if (recent > older * 1.1) return { direction: 'increasing', strength: 1, slope: 0.5 };
      if (recent < older * 0.9) return { direction: 'decreasing', strength: 1, slope: -0.5 };
      return { direction: 'stable', strength: 0, slope: 0 };
    }
  }

  /**
   * Predict next period value
   */
  predictNextPeriod(data, trend) {
    if (data.length === 0) return 0;

    // Simple moving average with trend adjustment
    const recentPeriods = 3;
    const recent = data.slice(-recentPeriods);
    const average = recent.reduce((a, b) => a + b, 0) / recent.length;

    // Apply trend
    let prediction = average;
    if (trend.direction === 'increasing') {
      prediction = average * (1 + parseFloat(trend.strength) * 0.1);
    } else if (trend.direction === 'decreasing') {
      prediction = average * (1 - parseFloat(trend.strength) * 0.1);
    }

    return Math.max(0, prediction);
  }

  /**
   * Calculate forecast confidence level
   */
  calculateConfidence(data) {
    if (data.length < 3) return 50;

    // Calculate variance
    const mean = stats.mean(data);
    const variance = stats.variance(data);
    const stdDev = Math.sqrt(variance);

    // Lower variance = higher confidence
    const coefficientOfVariation = stdDev / mean;

    // Convert to confidence percentage (inverse relationship)
    let confidence = 100 - (coefficientOfVariation * 100);
    confidence = Math.max(50, Math.min(95, confidence)); // Clamp between 50-95%

    return confidence;
  }

  /**
   * Generate recommendations based on forecast
   */
  generateRecommendations(trend, prediction, currentRate) {
    const recommendations = [];

    if (trend.direction === 'increasing') {
      recommendations.push({
        priority: 'HIGH',
        title: 'Increasing SLA Violations Trend',
        description: `Outlier rate is trending upward (${trend.strength}% strength). Predicted to reach ${prediction.toFixed(2)}% in next period.`,
        actions: [
          'Investigate root causes of increasing violations',
          'Review recent code deployments or infrastructure changes',
          'Consider scaling resources proactively',
          'Implement additional monitoring for early warning'
        ]
      });
    } else if (trend.direction === 'decreasing') {
      recommendations.push({
        priority: 'INFO',
        title: 'Improving SLA Performance',
        description: `Outlier rate is trending downward. Current optimizations appear effective.`,
        actions: [
          'Document recent improvements for future reference',
          'Continue current optimization strategies',
          'Consider applying successful patterns to other services'
        ]
      });
    } else {
      recommendations.push({
        priority: 'MEDIUM',
        title: 'Stable SLA Performance',
        description: `Outlier rate is stable at ${currentRate}%. Monitor for any sudden changes.`,
        actions: [
          'Maintain current monitoring and alerting',
          'Review thresholds to ensure they remain appropriate',
          'Plan proactive optimizations to improve further'
        ]
      });
    }

    // Additional recommendations based on predicted rate
    if (prediction > 5) {
      recommendations.push({
        priority: 'CRITICAL',
        title: 'High Violation Rate Predicted',
        description: `Predicted outlier rate of ${prediction.toFixed(2)}% exceeds acceptable thresholds.`,
        actions: [
          'Immediate performance review required',
          'Allocate resources for optimization sprint',
          'Consider emergency scaling measures',
          'Escalate to leadership if trend continues'
        ]
      });
    }

    return recommendations;
  }

  /**
   * Forecast by individual category
   */
  forecastByCategory(outliers) {
    const forecasts = {};

    Object.keys(outliers.summary.categories).forEach(category => {
      const catData = outliers.summary.categories[category];

      // Simulate historical trend for this category
      const historical = this.generateHistoricalTrend(parseFloat(catData.percentage));
      const trend = this.calculateTrend(historical);
      const prediction = this.predictNextPeriod(historical, trend);

      forecasts[category] = {
        current: parseFloat(catData.percentage),
        predicted: parseFloat(prediction.toFixed(2)),
        trend: trend.direction,
        recommendation: this.getCategoryRecommendation(category, trend, prediction)
      };
    });

    return forecasts;
  }

  /**
   * Get category-specific recommendation
   */
  getCategoryRecommendation(category, trend, prediction) {
    const recommendations = {
      sql: 'Optimize slow queries, add indexes, review execution plans',
      api: 'Review API endpoint performance, implement caching, optimize middleware',
      quote: 'Analyze quote calculation logic, consider caching frequently requested quotes',
      kafka: 'Check Kafka broker health, optimize consumer configuration, review partition strategy',
      redis: 'Monitor Redis memory, check connection pool settings, review cache hit rates',
      blob: 'Optimize blob access patterns, consider CDN for frequently accessed blobs',
      jvm_cpu: 'Profile JVM for CPU hotspots, optimize algorithms, consider scaling',
      jvm_memory: 'Analyze heap dumps, optimize object creation, tune GC settings',
      sqlserver_cpu: 'Review expensive queries, optimize stored procedures, add indexes',
      sqlserver_memory: 'Optimize query memory grants, review buffer pool usage',
      overall: 'Conduct comprehensive performance review across all services',
      radar: 'Review RADAR service configuration and resource allocation'
    };

    let rec = recommendations[category] || 'Monitor and optimize as needed';

    if (trend.direction === 'increasing') {
      rec = `URGENT: ${rec} (trending worse)`;
    }

    return rec;
  }

  /**
   * Calculate SLA compliance forecast
   */
  calculateComplianceForecast(outliers, targetSLA = 99.5) {
    const currentCompliance = 100 - parseFloat(outliers.summary.outlierPercentage);
    const gap = targetSLA - currentCompliance;

    return {
      currentCompliance: currentCompliance.toFixed(2),
      targetSLA,
      gap: gap.toFixed(2),
      status: gap <= 0 ? 'MEETING' : 'BELOW',
      improvementNeeded: gap > 0 ? `${gap.toFixed(2)}% improvement needed` : 'On target',
      estimatedTimeToTarget: gap > 0 ? this.estimateTimeToTarget(gap) : 'Already meeting target'
    };
  }

  /**
   * Estimate time to reach target SLA
   */
  estimateTimeToTarget(gap) {
    // Simple heuristic: assume 0.5% improvement per period with focused effort
    const improvementRate = 0.5;
    const periods = Math.ceil(gap / improvementRate);

    if (periods <= 2) return `${periods} period(s) with focused optimization`;
    if (periods <= 6) return `${periods} periods with sustained improvement efforts`;
    return `${periods}+ periods - requires significant optimization initiative`;
  }
}

export default ForecastingEngine;
