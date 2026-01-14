"""
Outlier Detector Module
Identifies SLA violations across all categories
"""

import pandas as pd
import numpy as np
from typing import Dict, List
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from config.sla_config import SLA_THRESHOLDS, CATEGORY_NAMES


class OutlierDetector:
    """Detect SLA outliers in performance data"""

    def __init__(self):
        self.sla_thresholds = SLA_THRESHOLDS
        self.category_names = CATEGORY_NAMES

    def detect_outliers(self, df: pd.DataFrame) -> Dict:
        """
        Detect all SLA outliers in the dataset

        Args:
            df: DataFrame with performance data

        Returns:
            Dictionary containing outliers by category and summary stats
        """
        outliers = {
            'sql': [],
            'quote': [],
            'api': [],
            'kafka': [],
            'redis': [],
            'blob': [],
            'jvm_cpu': [],
            'jvm_memory': [],
            'sqlserver_cpu': [],
            'sqlserver_memory': [],
            'overall': [],
            'radar': []
        }

        # Detect outliers for each category
        for category in outliers.keys():
            outliers[category] = self._detect_category_outliers(df, category)

        # Generate summary statistics
        summary = self._generate_summary(outliers, len(df))
        outliers['summary'] = summary

        return outliers

    def _detect_category_outliers(self, df: pd.DataFrame, category: str) -> List[Dict]:
        """Detect outliers for a specific category"""
        if category not in self.sla_thresholds:
            return []

        config = self.sla_thresholds[category]
        outliers_list = []

        # Filter rows that match this service category
        mask = self._matches_service(df, config['keywords'])

        if config['unit'] == 'msec':
            # Duration-based outliers
            if 'duration' in df.columns:
                duration_mask = df['duration'] > config['threshold']
                combined_mask = mask & duration_mask

                outlier_rows = df[combined_mask].copy()
                for idx, row in outlier_rows.iterrows():
                    outliers_list.append({
                        **row.to_dict(),
                        '_index': idx,
                        '_duration': row.get('duration', 0),
                        '_category': category
                    })

        elif config['unit'] == 'percent':
            # Resource usage outliers (CPU/Memory)
            metric_col = 'cpu' if 'cpu' in category else 'memory'

            if metric_col in df.columns:
                resource_mask = df[metric_col] > config['threshold']
                combined_mask = mask & resource_mask

                outlier_rows = df[combined_mask].copy()
                for idx, row in outlier_rows.iterrows():
                    outlier_dict = {
                        **row.to_dict(),
                        '_index': idx,
                        '_category': category
                    }
                    if 'cpu' in category:
                        outlier_dict['_cpu'] = row.get('cpu', 0)
                    else:
                        outlier_dict['_memory'] = row.get('memory', 0)

                    outliers_list.append(outlier_dict)

        return outliers_list

    def _matches_service(self, df: pd.DataFrame, keywords: List[str]) -> pd.Series:
        """Check if rows match service keywords"""
        # Create boolean mask
        mask = pd.Series([False] * len(df), index=df.index)

        # Check service column
        if 'service' in df.columns:
            for keyword in keywords:
                mask |= df['service'].astype(str).str.lower().str.contains(keyword, na=False)

        # Check operation column
        if 'operation' in df.columns:
            for keyword in keywords:
                mask |= df['operation'].astype(str).str.lower().str.contains(keyword, na=False)

        # Check source file
        if '_source_file' in df.columns:
            for keyword in keywords:
                mask |= df['_source_file'].astype(str).str.lower().str.contains(keyword, na=False)

        return mask

    def _generate_summary(self, outliers: Dict, total_records: int) -> Dict:
        """Generate summary statistics for outliers"""
        total_outliers = 0
        categories = {}

        for category, outlier_list in outliers.items():
            if category == 'summary':
                continue

            count = len(outlier_list)
            total_outliers += count

            if count > 0:
                # Extract metric values
                if category in ['jvm_cpu', 'sqlserver_cpu']:
                    values = [o.get('_cpu', 0) for o in outlier_list]
                elif category in ['jvm_memory', 'sqlserver_memory']:
                    values = [o.get('_memory', 0) for o in outlier_list]
                else:
                    values = [o.get('_duration', 0) for o in outlier_list]

                values = [v for v in values if v is not None and not pd.isna(v)]

                categories[category] = {
                    'count': count,
                    'percentage': round((count / total_records) * 100, 2) if total_records > 0 else 0,
                    'min': round(min(values), 2) if values else 0,
                    'max': round(max(values), 2) if values else 0,
                    'avg': round(np.mean(values), 2) if values else 0,
                    'threshold': self.sla_thresholds[category]['threshold']
                }

        return {
            'total_records': total_records,
            'total_outliers': total_outliers,
            'outlier_percentage': round((total_outliers / total_records) * 100, 2) if total_records > 0 else 0,
            'categories': categories
        }

    def get_top_outliers(self, outliers: Dict, n: int = 10) -> List[Dict]:
        """Get top N worst outliers across all categories"""
        all_outliers = []

        for category, outlier_list in outliers.items():
            if category == 'summary':
                continue

            all_outliers.extend(outlier_list)

        # Sort by metric value (duration, cpu, or memory)
        def get_metric_value(outlier):
            return max(
                outlier.get('_duration', 0) or 0,
                outlier.get('_cpu', 0) or 0,
                outlier.get('_memory', 0) or 0
            )

        all_outliers.sort(key=get_metric_value, reverse=True)

        return all_outliers[:n]

    def get_outliers_by_service(self, outliers: Dict) -> Dict[str, int]:
        """Count outliers by service name"""
        service_counts = {}

        for category, outlier_list in outliers.items():
            if category == 'summary':
                continue

            for outlier in outlier_list:
                service = outlier.get('service', 'Unknown')
                service_counts[service] = service_counts.get(service, 0) + 1

        return dict(sorted(service_counts.items(), key=lambda x: x[1], reverse=True))

    def get_outliers_dataframe(self, outliers: Dict, category: str = None) -> pd.DataFrame:
        """Convert outliers to DataFrame for display"""
        if category:
            # Get specific category
            outlier_list = outliers.get(category, [])
        else:
            # Get all outliers
            outlier_list = []
            for cat, cat_outliers in outliers.items():
                if cat != 'summary':
                    outlier_list.extend(cat_outliers)

        if not outlier_list:
            return pd.DataFrame()

        df = pd.DataFrame(outlier_list)

        # Select important columns
        important_cols = ['service', 'operation', '_duration', '_cpu', '_memory',
                          'traceid', 'time', 'status', '_category', '_source_file']

        available_cols = [col for col in important_cols if col in df.columns]
        df = df[available_cols]

        # Rename columns for display
        rename_map = {
            '_duration': 'Duration (ms)',
            '_cpu': 'CPU (%)',
            '_memory': 'Memory (%)',
            '_category': 'Category',
            '_source_file': 'Source File',
            'service': 'Service',
            'operation': 'Operation',
            'traceid': 'Trace ID',
            'time': 'Timestamp',
            'status': 'Status'
        }

        df = df.rename(columns=rename_map)

        return df
