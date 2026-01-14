"""
Visualization Module
Generate interactive charts and graphs using Plotly
"""

import plotly.graph_objects as go
import plotly.express as px
from plotly.subplots import make_subplots
import pandas as pd
import numpy as np
from typing import Dict, List
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from config.sla_config import CHART_COLORS, CATEGORY_NAMES


class Visualizations:
    """Generate interactive visualizations"""

    def __init__(self):
        self.colors = CHART_COLORS
        self.category_names = CATEGORY_NAMES

    def create_outliers_by_category_chart(self, outliers: Dict) -> go.Figure:
        """Bar chart showing outliers by category"""
        summary = outliers.get('summary', {})
        categories = summary.get('categories', {})

        if not categories:
            return self._create_empty_chart("No outliers detected")

        cat_names = [self.category_names.get(cat, cat) for cat in categories.keys()]
        counts = [data['count'] for data in categories.values()]

        fig = go.Figure(data=[
            go.Bar(
                x=cat_names,
                y=counts,
                marker=dict(
                    color=self.colors['danger'],
                    line=dict(color=self.colors['dark'], width=2)
                ),
                text=counts,
                textposition='outside'
            )
        ])

        fig.update_layout(
            title="SLA Violations by Category",
            xaxis_title="Category",
            yaxis_title="Count",
            template="plotly_white",
            height=400
        )

        return fig

    def create_compliance_chart(self, outliers: Dict) -> go.Figure:
        """Doughnut chart showing SLA compliance rate"""
        summary = outliers.get('summary', {})
        total = summary.get('total_records', 0)
        violations = summary.get('total_outliers', 0)
        compliant = total - violations

        if total == 0:
            return self._create_empty_chart("No data available")

        fig = go.Figure(data=[
            go.Pie(
                labels=['Compliant', 'Violations'],
                values=[compliant, violations],
                hole=0.5,
                marker=dict(colors=[self.colors['success'], self.colors['danger']]),
                textinfo='label+percent',
                textfont=dict(size=14)
            )
        ])

        fig.update_layout(
            title=f"SLA Compliance Rate: {summary.get('outlier_percentage', 0):.2f}% Violations",
            template="plotly_white",
            height=400
        )

        return fig

    def create_performance_distribution_chart(self, outliers: Dict) -> go.Figure:
        """Grouped bar chart showing performance distribution"""
        summary = outliers.get('summary', {})
        categories = summary.get('categories', {})

        if not categories:
            return self._create_empty_chart("No outliers detected")

        cat_names = [self.category_names.get(cat, cat) for cat in categories.keys()]
        maxs = [data['max'] for data in categories.values()]
        avgs = [data['avg'] for data in categories.values()]
        thresholds = [data['threshold'] for data in categories.values()]

        fig = go.Figure()

        fig.add_trace(go.Bar(
            name='Max',
            x=cat_names,
            y=maxs,
            marker=dict(color=self.colors['danger'])
        ))

        fig.add_trace(go.Bar(
            name='Average',
            x=cat_names,
            y=avgs,
            marker=dict(color=self.colors['info'])
        ))

        fig.add_trace(go.Scatter(
            name='Threshold',
            x=cat_names,
            y=thresholds,
            mode='lines+markers',
            line=dict(color=self.colors['warning'], width=3, dash='dash'),
            marker=dict(size=8)
        ))

        fig.update_layout(
            title="Performance Distribution by Category",
            xaxis_title="Category",
            yaxis_title="Duration (ms) / Percentage (%)",
            barmode='group',
            template="plotly_white",
            height=500,
            legend=dict(x=0.01, y=0.99)
        )

        return fig

    def create_bottlenecks_chart(self, bottlenecks: List[Dict]) -> go.Figure:
        """Horizontal bar chart showing top bottleneck services"""
        if not bottlenecks:
            return self._create_empty_chart("No bottlenecks identified")

        # Take top 10
        top_bottlenecks = bottlenecks[:10]

        services = [b['service'] for b in top_bottlenecks]
        severities = [b['severity'] for b in top_bottlenecks]

        # Reverse for better display
        services = services[::-1]
        severities = severities[::-1]

        fig = go.Figure(data=[
            go.Bar(
                y=services,
                x=severities,
                orientation='h',
                marker=dict(
                    color=severities,
                    colorscale='Reds',
                    showscale=True,
                    colorbar=dict(title="Severity")
                ),
                text=[f"{s:.1f}" for s in severities],
                textposition='outside'
            )
        ])

        fig.update_layout(
            title="Top Bottleneck Services by Severity",
            xaxis_title="Severity Score",
            yaxis_title="Service",
            template="plotly_white",
            height=500
        )

        return fig

    def create_trends_chart(self, forecast: Dict) -> go.Figure:
        """Line chart showing historical and predicted trends"""
        historical = forecast.get('historical_data', [])

        if not historical:
            return self._create_empty_chart("No forecast data available")

        periods = list(range(1, len(historical) + 1))

        fig = go.Figure()

        # Historical data
        fig.add_trace(go.Scatter(
            x=periods,
            y=historical,
            mode='lines+markers',
            name='Historical',
            line=dict(color=self.colors['info'], width=3),
            marker=dict(size=8)
        ))

        # Current and predictions
        current = forecast.get('current_outlier_rate', 0)
        predictions = forecast.get('predictions', {})

        future_periods = [len(historical),
                         len(historical) + 1,
                         len(historical) + 2,
                         len(historical) + 3]

        future_values = [
            current,
            predictions.get('next_period', 0),
            predictions.get('two_periods_ahead', 0),
            predictions.get('three_periods_ahead', 0)
        ]

        fig.add_trace(go.Scatter(
            x=future_periods,
            y=future_values,
            mode='lines+markers',
            name='Predicted',
            line=dict(color=self.colors['warning'], width=3, dash='dash'),
            marker=dict(size=10, symbol='diamond')
        ))

        fig.update_layout(
            title=f"SLA Trend Analysis - {forecast.get('trend', 'Unknown').title()} Trend",
            xaxis_title="Period",
            yaxis_title="Outlier Percentage (%)",
            template="plotly_white",
            height=400,
            legend=dict(x=0.01, y=0.99)
        )

        return fig

    def create_category_forecast_chart(self, category_forecasts: Dict) -> go.Figure:
        """Bar chart comparing current vs predicted by category"""
        if not category_forecasts:
            return self._create_empty_chart("No category forecasts available")

        categories = list(category_forecasts.keys())
        cat_names = [self.category_names.get(cat, cat) for cat in categories]
        current_values = [data['current'] for data in category_forecasts.values()]
        predicted_values = [data['predicted'] for data in category_forecasts.values()]

        fig = go.Figure()

        fig.add_trace(go.Bar(
            name='Current',
            x=cat_names,
            y=current_values,
            marker=dict(color=self.colors['info'])
        ))

        fig.add_trace(go.Bar(
            name='Predicted',
            x=cat_names,
            y=predicted_values,
            marker=dict(color=self.colors['warning'])
        ))

        fig.update_layout(
            title="Current vs Predicted Outlier Rate by Category",
            xaxis_title="Category",
            yaxis_title="Outlier Percentage (%)",
            barmode='group',
            template="plotly_white",
            height=500,
            legend=dict(x=0.01, y=0.99)
        )

        return fig

    def create_timeline_chart(self, df: pd.DataFrame, outliers: Dict) -> go.Figure:
        """Timeline chart showing outliers over time"""
        if 'time' not in df.columns:
            return self._create_empty_chart("No time data available")

        try:
            # Convert time to datetime
            df_copy = df.copy()
            df_copy['time'] = pd.to_datetime(df_copy['time'], errors='coerce')
            df_copy = df_copy.dropna(subset=['time'])

            if len(df_copy) == 0:
                return self._create_empty_chart("No valid time data")

            # Group by hour and count outliers
            df_copy['hour'] = df_copy['time'].dt.hour

            # Collect all outliers
            outlier_indices = set()
            for category, outlier_list in outliers.items():
                if category == 'summary':
                    continue
                for outlier in outlier_list:
                    outlier_indices.add(outlier.get('_index'))

            df_copy['is_outlier'] = df_copy.index.isin(outlier_indices)

            hourly_counts = df_copy.groupby('hour')['is_outlier'].sum().reset_index()
            hourly_counts.columns = ['Hour', 'Outliers']

            fig = go.Figure(data=[
                go.Bar(
                    x=hourly_counts['Hour'],
                    y=hourly_counts['Outliers'],
                    marker=dict(
                        color=hourly_counts['Outliers'],
                        colorscale='Reds',
                        showscale=True
                    )
                )
            ])

            fig.update_layout(
                title="Outlier Distribution by Hour of Day",
                xaxis_title="Hour",
                yaxis_title="Number of Outliers",
                template="plotly_white",
                height=400
            )

            return fig

        except Exception as e:
            return self._create_empty_chart(f"Error creating timeline: {str(e)}")

    def create_service_heatmap(self, bottlenecks: List[Dict]) -> go.Figure:
        """Heatmap showing service performance"""
        if not bottlenecks:
            return self._create_empty_chart("No bottleneck data available")

        services = [b['service'] for b in bottlenecks[:10]]
        metrics = ['Outlier Count', 'Avg Impact', 'Severity']

        data = [
            [b['outlier_count'] for b in bottlenecks[:10]],
            [b['avg_impact'] for b in bottlenecks[:10]],
            [b['severity'] for b in bottlenecks[:10]]
        ]

        fig = go.Figure(data=go.Heatmap(
            z=data,
            x=services,
            y=metrics,
            colorscale='Reds',
            text=[[f"{val:.1f}" for val in row] for row in data],
            texttemplate="%{text}",
            textfont={"size": 10}
        ))

        fig.update_layout(
            title="Service Performance Heatmap",
            xaxis_title="Service",
            yaxis_title="Metric",
            template="plotly_white",
            height=300
        )

        return fig

    def _create_empty_chart(self, message: str) -> go.Figure:
        """Create an empty chart with a message"""
        fig = go.Figure()

        fig.add_annotation(
            text=message,
            xref="paper",
            yref="paper",
            x=0.5,
            y=0.5,
            showarrow=False,
            font=dict(size=16, color="gray")
        )

        fig.update_layout(
            template="plotly_white",
            height=400,
            xaxis=dict(visible=False),
            yaxis=dict(visible=False)
        )

        return fig
