"""
Data Parser Module
Handles CSV and Excel file parsing with smart column mapping
"""

import pandas as pd
import numpy as np
from typing import Dict, List, Tuple, Optional
import os
from datetime import datetime
import sys
sys.path.append(os.path.dirname(os.path.dirname(__file__)))
from config.sla_config import COLUMN_MAPPINGS, UNIT_CONVERSIONS


class DataParser:
    """Parse and normalize CSV/Excel data files"""

    def __init__(self):
        self.column_mappings = COLUMN_MAPPINGS
        self.unit_conversions = UNIT_CONVERSIONS

    def parse_files(self, uploaded_files) -> Tuple[pd.DataFrame, Dict]:
        """
        Parse multiple uploaded files

        Args:
            uploaded_files: List of uploaded file objects

        Returns:
            Tuple of (combined DataFrame, metadata dict)
        """
        all_data = []
        metadata = {
            'files_processed': 0,
            'total_records': 0,
            'files_list': []
        }

        for uploaded_file in uploaded_files:
            try:
                # Determine file type and parse
                file_ext = os.path.splitext(uploaded_file.name)[1].lower()

                if file_ext == '.csv':
                    df = pd.read_csv(uploaded_file)
                elif file_ext in ['.xlsx', '.xls']:
                    df = pd.read_excel(uploaded_file, sheet_name=None)
                    # Combine all sheets
                    if isinstance(df, dict):
                        dfs = []
                        for sheet_name, sheet_df in df.items():
                            sheet_df['_sheet'] = sheet_name
                            dfs.append(sheet_df)
                        df = pd.concat(dfs, ignore_index=True)
                else:
                    continue

                # Add source file info
                df['_source_file'] = uploaded_file.name

                # Clean and normalize
                df = self.clean_dataframe(df)

                all_data.append(df)

                metadata['files_processed'] += 1
                metadata['total_records'] += len(df)
                metadata['files_list'].append({
                    'name': uploaded_file.name,
                    'records': len(df),
                    'type': file_ext
                })

            except Exception as e:
                print(f"Error parsing {uploaded_file.name}: {str(e)}")
                continue

        # Combine all dataframes
        if all_data:
            combined_df = pd.concat(all_data, ignore_index=True)
            return combined_df, metadata
        else:
            return pd.DataFrame(), metadata

    def parse_directory(self, directory_path: str) -> Tuple[pd.DataFrame, Dict]:
        """
        Parse all CSV/Excel files in a directory

        Args:
            directory_path: Path to directory containing data files

        Returns:
            Tuple of (combined DataFrame, metadata dict)
        """
        all_data = []
        metadata = {
            'files_processed': 0,
            'total_records': 0,
            'files_list': []
        }

        for filename in os.listdir(directory_path):
            file_path = os.path.join(directory_path, filename)
            file_ext = os.path.splitext(filename)[1].lower()

            try:
                if file_ext == '.csv':
                    df = pd.read_csv(file_path)
                elif file_ext in ['.xlsx', '.xls']:
                    df = pd.read_excel(file_path, sheet_name=None)
                    if isinstance(df, dict):
                        dfs = []
                        for sheet_name, sheet_df in df.items():
                            sheet_df['_sheet'] = sheet_name
                            dfs.append(sheet_df)
                        df = pd.concat(dfs, ignore_index=True)
                else:
                    continue

                df['_source_file'] = filename
                df = self.clean_dataframe(df)
                all_data.append(df)

                metadata['files_processed'] += 1
                metadata['total_records'] += len(df)
                metadata['files_list'].append({
                    'name': filename,
                    'records': len(df),
                    'type': file_ext
                })

            except Exception as e:
                print(f"Error parsing {filename}: {str(e)}")
                continue

        if all_data:
            combined_df = pd.concat(all_data, ignore_index=True)
            return combined_df, metadata
        else:
            return pd.DataFrame(), metadata

    def clean_dataframe(self, df: pd.DataFrame) -> pd.DataFrame:
        """
        Clean and normalize dataframe columns

        Args:
            df: Input DataFrame

        Returns:
            Cleaned DataFrame
        """
        # Normalize column names
        df.columns = [self._normalize_column_name(col) for col in df.columns]

        # Map columns to standard names
        df = self._map_columns(df)

        # Convert units
        df = self._convert_units(df)

        # Remove rows with all null values
        df = df.dropna(how='all')

        return df

    def _normalize_column_name(self, col: str) -> str:
        """Normalize column name to lowercase with underscores"""
        return str(col).lower().strip().replace(' ', '_')

    def _map_columns(self, df: pd.DataFrame) -> pd.DataFrame:
        """Map column names to standard field names"""
        rename_dict = {}

        for standard_name, variants in self.column_mappings.items():
            for col in df.columns:
                if any(variant in col.lower() for variant in variants):
                    rename_dict[col] = standard_name
                    break

        # Rename columns
        df = df.rename(columns=rename_dict)

        return df

    def _convert_units(self, df: pd.DataFrame) -> pd.DataFrame:
        """Convert time units to milliseconds and normalize percentages"""

        # Convert duration to milliseconds
        if 'duration' in df.columns:
            df['duration'] = df.apply(
                lambda row: self._convert_to_milliseconds(row['duration'], df.columns),
                axis=1
            )

        # Normalize CPU percentage
        if 'cpu' in df.columns:
            df['cpu'] = df['cpu'].apply(self._normalize_percentage)

        # Normalize memory percentage
        if 'memory' in df.columns:
            df['memory'] = df['memory'].apply(self._normalize_percentage)

        return df

    def _convert_to_milliseconds(self, value, columns) -> Optional[float]:
        """Convert duration value to milliseconds"""
        if pd.isna(value):
            return None

        try:
            num_value = float(value)
        except (ValueError, TypeError):
            return None

        # Check column names for unit indicators
        col_str = ' '.join([str(c).lower() for c in columns])

        if 'sec' in col_str and 'msec' not in col_str and 'ms' not in col_str:
            return num_value * self.unit_conversions['sec_to_msec']
        elif 'min' in col_str:
            return num_value * self.unit_conversions['min_to_msec']
        elif 'ms' in col_str or 'msec' in col_str:
            return num_value
        else:
            # Heuristic: if value < 10, likely seconds
            if 0 < num_value < 10:
                return num_value * self.unit_conversions['sec_to_msec']
            return num_value

    def _normalize_percentage(self, value) -> Optional[float]:
        """Normalize percentage value to 0-100 range"""
        if pd.isna(value):
            return None

        try:
            num_value = float(value)
        except (ValueError, TypeError):
            return None

        # If between 0 and 1, convert to percentage
        if 0 <= num_value <= 1:
            return num_value * 100

        return num_value

    def get_column_statistics(self, df: pd.DataFrame) -> Dict:
        """Generate statistics about the dataframe columns"""
        stats = {}

        for col in df.columns:
            if col.startswith('_'):
                continue

            non_null = df[col].notna().sum()
            unique_count = df[col].nunique()

            col_stats = {
                'total': len(df),
                'non_null': int(non_null),
                'null_count': int(len(df) - non_null),
                'unique': int(unique_count),
                'data_type': str(df[col].dtype)
            }

            # Add numeric statistics if applicable
            if pd.api.types.is_numeric_dtype(df[col]):
                col_stats['min'] = float(df[col].min()) if non_null > 0 else None
                col_stats['max'] = float(df[col].max()) if non_null > 0 else None
                col_stats['mean'] = float(df[col].mean()) if non_null > 0 else None
                col_stats['median'] = float(df[col].median()) if non_null > 0 else None

            stats[col] = col_stats

        return stats
