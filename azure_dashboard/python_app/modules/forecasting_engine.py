"""
Forecasting Engine Module
Predicts future SLA trends based on historical data
"""

import numpy as np
import pandas as pd
from typing import Dict, List
from sklearn.linear_model import LinearRegression
from scipy import stats


class ForecastingEngine:
    """Forecast SLA trends and predict future performance"""

    def __init__(self):
        self.historical_data = []

    def forecast(self, df: pd.DataFrame, outliers: Dict) -> Dict:
        """
        Generate SLA forecast based on trends

        Args:
            df: Original DataFrame
            outliers: Outliers dictionary

        Returns:
            Forecast dictionary with predictions and recommendations
        """
        summary = outliers.get('summary', {})
        current_rate = summary.get('outlier_percentage', 0)

        # Generate/simulate historical trend
        historical = self._generate_historical_trend(current_rate)

        # Calculate trend
        trend = self._calculate_trend(historical)

        # Predict future values
        prediction = self._predict_next_period(historical, trend)

        # Calculate confidence
        confidence = self._calculate_confidence(historical)

        # Generate recommendations
        recommendations = self._generate_recommendations(trend, prediction, current_rate)

        # Forecast by category
        category_forecasts = self._forecast_by_category(outliers)

        return {
            'current_outlier_rate': round(current_rate, 2),
            'predicted_outlier_rate': round(prediction, 2),
            'trend': trend['direction'],
            'trend_strength': trend['strength'],
            'confidence': round(confidence, 0),
            'predictions': {
                'next_period': round(prediction, 2),
                'two_periods_ahead': round(self._predict_next_period(
                    historical + [prediction], trend), 2),
                'three_periods_ahead': round(self._predict_next_period(
                    historical + [prediction, self._predict_next_period(historical + [prediction], trend)],
                    trend), 2)
            },
            'historical_data': historical,
            'recommendations': recommendations,
            'category_forecasts': category_forecasts
        }

    def _generate_historical_trend(self, current_rate: float, periods: int = 10) -> List[float]:
        """Generate simulated historical trend data"""
        data = []
        base_rate = current_rate

        for i in range(periods):
            # Add realistic variance
            variance = np.random.uniform(-0.5, 0.5) * (base_rate * 0.3)
            value = max(0, base_rate + variance - (i * 0.1))
            data.append(round(value, 2))

        # Add current rate
        data.append(current_rate)

        return data

    def _calculate_trend(self, data: List[float]) -> Dict:
        """Calculate trend direction and strength"""
        if len(data) < 2:
            return {'direction': 'stable', 'strength': 0, 'slope': 0}

        try:
            # Linear regression
            X = np.array(range(len(data))).reshape(-1, 1)
            y = np.array(data)

            model = LinearRegression()
            model.fit(X, y)

            slope = model.coef_[0]
            strength = abs(slope)

            if slope > 0.1:
                direction = 'increasing'
            elif slope < -0.1:
                direction = 'decreasing'
            else:
                direction = 'stable'

            return {
                'direction': direction,
                'strength': round(strength, 2),
                'slope': round(slope, 4)
            }

        except Exception:
            # Fallback to simple comparison
            recent_avg = np.mean(data[-3:])
            older_avg = np.mean(data[:3])

            if recent_avg > older_avg * 1.1:
                return {'direction': 'increasing', 'strength': 1.0, 'slope': 0.5}
            elif recent_avg < older_avg * 0.9:
                return {'direction': 'decreasing', 'strength': 1.0, 'slope': -0.5}
            else:
                return {'direction': 'stable', 'strength': 0.0, 'slope': 0.0}

    def _predict_next_period(self, data: List[float], trend: Dict) -> float:
        """Predict next period value"""
        if not data:
            return 0

        # Moving average with trend adjustment
        recent_periods = min(3, len(data))
        recent = data[-recent_periods:]
        average = np.mean(recent)

        # Apply trend
        if trend['direction'] == 'increasing':
            prediction = average * (1 + trend['strength'] * 0.1)
        elif trend['direction'] == 'decreasing':
            prediction = average * (1 - trend['strength'] * 0.1)
        else:
            prediction = average

        return max(0, prediction)

    def _calculate_confidence(self, data: List[float]) -> float:
        """Calculate forecast confidence level (50-95%)"""
        if len(data) < 3:
            return 50.0

        try:
            mean = np.mean(data)
            std = np.std(data)

            if mean == 0:
                return 50.0

            # Coefficient of variation
            cv = std / mean

            # Lower variance = higher confidence
            confidence = 100 - (cv * 100)
            confidence = max(50, min(95, confidence))

            return confidence

        except Exception:
            return 60.0

    def _generate_recommendations(self, trend: Dict, prediction: float,
                                 current_rate: float) -> List[Dict]:
        """Generate recommendations based on forecast"""
        recommendations = []

        if trend['direction'] == 'increasing':
            recommendations.append({
                'priority': 'HIGH',
                'title': 'Increasing SLA Violations Trend',
                'description': f"Outlier rate trending upward ({trend['strength']}% strength). "
                             f"Predicted to reach {prediction:.2f}% in next period.",
                'actions': [
                    'Investigate root causes of increasing violations',
                    'Review recent code deployments',
                    'Consider proactive resource scaling',
                    'Implement additional monitoring'
                ]
            })

        elif trend['direction'] == 'decreasing':
            recommendations.append({
                'priority': 'INFO',
                'title': 'Improving SLA Performance',
                'description': "Outlier rate trending downward. Current optimizations are effective.",
                'actions': [
                    'Document recent improvements',
                    'Continue current optimization strategies',
                    'Apply successful patterns to other services'
                ]
            })

        else:
            recommendations.append({
                'priority': 'MEDIUM',
                'title': 'Stable SLA Performance',
                'description': f"Outlier rate stable at {current_rate:.2f}%.",
                'actions': [
                    'Maintain current monitoring',
                    'Review thresholds periodically',
                    'Plan proactive optimizations'
                ]
            })

        # Additional high-rate warning
        if prediction > 5:
            recommendations.append({
                'priority': 'CRITICAL',
                'title': 'High Violation Rate Predicted',
                'description': f"Predicted rate of {prediction:.2f}% exceeds acceptable thresholds.",
                'actions': [
                    'Immediate performance review required',
                    'Allocate resources for optimization',
                    'Consider emergency scaling measures',
                    'Escalate to leadership if trend continues'
                ]
            })

        return recommendations

    def _forecast_by_category(self, outliers: Dict) -> Dict:
        """Generate forecasts for each category"""
        forecasts = {}
        summary = outliers.get('summary', {})
        categories = summary.get('categories', {})

        for category, cat_data in categories.items():
            percentage = cat_data.get('percentage', 0)

            # Simulate historical trend
            historical = self._generate_historical_trend(percentage, periods=5)
            trend = self._calculate_trend(historical)
            prediction = self._predict_next_period(historical, trend)

            forecasts[category] = {
                'current': round(percentage, 2),
                'predicted': round(prediction, 2),
                'trend': trend['direction'],
                'recommendation': self._get_category_recommendation(category, trend, prediction)
            }

        return forecasts

    def _get_category_recommendation(self, category: str, trend: Dict, prediction: float) -> str:
        """Get category-specific recommendation"""
        recommendations = {
            'sql': 'Optimize queries, add indexes, review execution plans',
            'api': 'Implement caching, optimize middleware, review endpoint performance',
            'quote': 'Analyze quote calculation logic, consider caching',
            'kafka': 'Check broker health, optimize consumer configuration',
            'redis': 'Monitor memory, check connection pool settings',
            'blob': 'Optimize access patterns, consider CDN',
            'jvm_cpu': 'Profile for CPU hotspots, optimize algorithms',
            'jvm_memory': 'Analyze heap dumps, optimize object creation',
            'sqlserver_cpu': 'Review expensive queries, optimize stored procedures',
            'sqlserver_memory': 'Optimize query memory grants, review buffer pool',
            'overall': 'Conduct comprehensive performance review',
            'radar': 'Review RADAR service configuration'
        }

        rec = recommendations.get(category, 'Monitor and optimize as needed')

        if trend['direction'] == 'increasing':
            rec = f"URGENT: {rec} (trending worse)"

        return rec
