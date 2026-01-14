"""
Correlation Analyzer Module
Identifies bottlenecks, correlations, and patterns
"""

import pandas as pd
import numpy as np
from typing import Dict, List
from datetime import datetime
from scipy import stats as scipy_stats


class CorrelationAnalyzer:
    """Analyze correlations and identify bottlenecks"""

    def __init__(self):
        self.bottlenecks = []
        self.correlations = []
        self.insights = []

    def analyze(self, df: pd.DataFrame, outliers: Dict) -> Dict:
        """
        Perform complete correlation analysis

        Args:
            df: Original DataFrame
            outliers: Outliers dictionary from OutlierDetector

        Returns:
            Dictionary with bottlenecks, correlations, and insights
        """
        self.df = df
        self.outliers = outliers

        # Identify bottleneck services
        self._identify_bottleneck_services()

        # Analyze temporal patterns
        self._analyze_temporal_patterns()

        # Correlate resource usage with performance
        self._correlate_resource_usage()

        # Identify cascading failures
        self._identify_cascading_failures()

        # Generate actionable insights
        self._generate_insights()

        return {
            'bottlenecks': self.bottlenecks,
            'correlations': self.correlations,
            'insights': self.insights,
            'summary': self._generate_summary()
        }

    def _identify_bottleneck_services(self):
        """Identify which services are causing bottlenecks"""
        service_counts = {}
        service_impact = {}

        # Count outliers by service
        for category, outlier_list in self.outliers.items():
            if category == 'summary':
                continue

            for outlier in outlier_list:
                service = outlier.get('service', outlier.get('operation', category))

                service_counts[service] = service_counts.get(service, 0) + 1

                # Calculate impact
                impact = max(
                    outlier.get('_duration', 0) or 0,
                    outlier.get('_cpu', 0) or 0,
                    outlier.get('_memory', 0) or 0
                )
                service_impact[service] = service_impact.get(service, 0) + impact

        # Calculate severity scores
        bottlenecks = []
        for service in service_counts.keys():
            count = service_counts[service]
            impact = service_impact[service]
            avg_impact = impact / count if count > 0 else 0

            severity = self._calculate_severity(count, impact, service_counts, service_impact)

            bottlenecks.append({
                'service': service,
                'outlier_count': count,
                'total_impact': round(impact, 2),
                'avg_impact': round(avg_impact, 2),
                'severity': round(severity, 2)
            })

        # Sort by severity
        self.bottlenecks = sorted(bottlenecks, key=lambda x: x['severity'], reverse=True)[:10]

    def _calculate_severity(self, count: int, impact: float,
                           all_counts: Dict, all_impacts: Dict) -> float:
        """Calculate severity score (0-100)"""
        max_count = max(all_counts.values()) if all_counts else 1
        max_impact = max(all_impacts.values()) if all_impacts else 1

        count_score = (count / max_count) * 40 if max_count > 0 else 0
        impact_score = (impact / max_impact) * 60 if max_impact > 0 else 0

        return count_score + impact_score

    def _analyze_temporal_patterns(self):
        """Analyze time-based patterns in outliers"""
        if 'time' not in self.df.columns:
            return

        try:
            # Convert time column to datetime
            time_series = pd.to_datetime(self.df['time'], errors='coerce')

            if time_series.isna().all():
                return

            # Extract hour from timestamps
            hourly_outliers = {}

            for category, outlier_list in self.outliers.items():
                if category == 'summary':
                    continue

                for outlier in outlier_list:
                    time_val = outlier.get('time')
                    if not time_val:
                        continue

                    try:
                        dt = pd.to_datetime(time_val)
                        hour = dt.hour

                        if hour not in hourly_outliers:
                            hourly_outliers[hour] = {'count': 0, 'categories': {}}

                        hourly_outliers[hour]['count'] += 1
                        hourly_outliers[hour]['categories'][category] = \
                            hourly_outliers[hour]['categories'].get(category, 0) + 1

                    except:
                        continue

            # Find peak hours
            if hourly_outliers:
                peak_hours = sorted(hourly_outliers.items(),
                                  key=lambda x: x[1]['count'],
                                  reverse=True)[:3]

                if peak_hours:
                    peak_hour_str = ', '.join([f"{h}:00" for h, _ in peak_hours])
                    self.correlations.append({
                        'type': 'temporal',
                        'finding': 'Peak Outlier Hours',
                        'data': peak_hours,
                        'description': f"Highest outlier activity during hours: {peak_hour_str}"
                    })

        except Exception as e:
            print(f"Error in temporal analysis: {str(e)}")

    def _correlate_resource_usage(self):
        """Correlate system resource usage with performance degradation"""
        cpu_outliers = self.outliers.get('jvm_cpu', []) + self.outliers.get('sqlserver_cpu', [])
        memory_outliers = self.outliers.get('jvm_memory', []) + self.outliers.get('sqlserver_memory', [])

        slow_ops = (self.outliers.get('sql', []) +
                   self.outliers.get('api', []) +
                   self.outliers.get('overall', []))

        # Check CPU correlation
        if cpu_outliers and slow_ops:
            overlap = self._calculate_overlap(cpu_outliers, slow_ops)
            if overlap > 0.3:
                self.correlations.append({
                    'type': 'resource',
                    'finding': 'CPU-Performance Correlation',
                    'confidence': f"{int(overlap * 100)}%",
                    'description': f"High CPU usage correlates with {int(overlap * 100)}% of slow operations."
                })

        # Check memory correlation
        if memory_outliers and slow_ops:
            overlap = self._calculate_overlap(memory_outliers, slow_ops)
            if overlap > 0.3:
                self.correlations.append({
                    'type': 'resource',
                    'finding': 'Memory-Performance Correlation',
                    'confidence': f"{int(overlap * 100)}%",
                    'description': f"High memory usage correlates with {int(overlap * 100)}% of slow operations."
                })

    def _calculate_overlap(self, set1: List, set2: List) -> float:
        """Calculate overlap between two sets of outliers"""
        if not set1 or not set2:
            return 0.0

        # Simple heuristic based on counts
        return min(len(set1), len(set2)) / max(len(set1), len(set2))

    def _identify_cascading_failures(self):
        """Identify cascading failures using trace IDs"""
        trace_groups = {}

        # Group outliers by trace ID
        for category, outlier_list in self.outliers.items():
            if category == 'summary':
                continue

            for outlier in outlier_list:
                trace_id = outlier.get('traceid')
                if not trace_id or pd.isna(trace_id):
                    continue

                if trace_id not in trace_groups:
                    trace_groups[trace_id] = []

                trace_groups[trace_id].append({
                    'category': category,
                    **outlier
                })

        # Find traces with multiple outliers (cascading failures)
        cascading_failures = []
        for trace_id, outliers_in_trace in trace_groups.items():
            if len(outliers_in_trace) > 1:
                categories = list(set([o['category'] for o in outliers_in_trace]))
                total_duration = sum([o.get('_duration', 0) or 0 for o in outliers_in_trace])

                cascading_failures.append({
                    'trace_id': trace_id,
                    'affected_services': len(outliers_in_trace),
                    'categories': categories,
                    'total_duration': round(total_duration, 2)
                })

        if cascading_failures:
            cascading_failures.sort(key=lambda x: x['affected_services'], reverse=True)

            self.correlations.append({
                'type': 'cascading',
                'finding': 'Cascading Failures Detected',
                'count': len(cascading_failures),
                'data': cascading_failures[:5],
                'description': f"Found {len(cascading_failures)} traces with multiple service failures."
            })

    def _generate_insights(self):
        """Generate actionable insights"""
        summary = self.outliers.get('summary', {})

        # Insight 1: Top bottleneck
        if self.bottlenecks:
            top = self.bottlenecks[0]
            self.insights.append({
                'priority': 'HIGH',
                'category': 'Performance',
                'title': f"Primary Bottleneck: {top['service']}",
                'description': f"{top['service']} has {top['outlier_count']} SLA violations "
                             f"with average impact of {top['avg_impact']:.2f}ms.",
                'recommendation': f"Focus optimization on {top['service']} for highest performance gains."
            })

        # Insight 2: Resource constraints
        resource_corrs = [c for c in self.correlations if c['type'] == 'resource']
        if resource_corrs:
            self.insights.append({
                'priority': 'HIGH',
                'category': 'Infrastructure',
                'title': 'System Resource Constraints Detected',
                'description': ', '.join([c['finding'] for c in resource_corrs]),
                'recommendation': 'Consider vertical or horizontal scaling to address resource constraints.'
            })

        # Insight 3: Cascading failures
        cascading = next((c for c in self.correlations if c['type'] == 'cascading'), None)
        if cascading:
            self.insights.append({
                'priority': 'CRITICAL',
                'category': 'Reliability',
                'title': 'Cascading Failures Impact Multiple Services',
                'description': f"{cascading['count']} transactions experienced failures across multiple services.",
                'recommendation': 'Implement circuit breakers and improve error handling.'
            })

        # Insight 4: SQL performance
        sql_outliers = self.outliers.get('sql', [])
        if sql_outliers:
            count = len(sql_outliers)
            total = summary.get('total_records', 1)
            pct = (count / total) * 100

            priority = 'HIGH' if pct > 5 else 'MEDIUM'
            self.insights.append({
                'priority': priority,
                'category': 'Database',
                'title': 'SQL Performance Issues',
                'description': f"{count} SQL operations ({pct:.2f}%) exceeded 100ms threshold.",
                'recommendation': 'Review slow queries, add indexes, optimize query plans.'
            })

        # Insight 5: API performance
        api_outliers = self.outliers.get('api', [])
        if api_outliers:
            count = len(api_outliers)
            self.insights.append({
                'priority': 'HIGH' if count > 10 else 'MEDIUM',
                'category': 'API',
                'title': 'API Performance Degradation',
                'description': f"{count} API transactions exceeded 1000ms threshold.",
                'recommendation': 'Implement caching, optimize middleware, review endpoint performance.'
            })

    def _generate_summary(self) -> Dict:
        """Generate correlation summary"""
        return {
            'total_bottlenecks': len(self.bottlenecks),
            'top_bottleneck': self.bottlenecks[0] if self.bottlenecks else None,
            'correlations_found': len(self.correlations),
            'insights_generated': len(self.insights),
            'critical_insights': len([i for i in self.insights if i['priority'] == 'CRITICAL']),
            'high_priority_insights': len([i for i in self.insights if i['priority'] == 'HIGH'])
        }
