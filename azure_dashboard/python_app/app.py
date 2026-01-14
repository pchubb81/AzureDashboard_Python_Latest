"""
Azure Performance Analyzer - Streamlit Application
Main entry point for the interactive web dashboard
"""

import streamlit as st
import pandas as pd
import sys
import os
from datetime import datetime
import json

# Add modules to path
sys.path.append(os.path.dirname(__file__))

from modules.data_parser import DataParser
from modules.outlier_detector import OutlierDetector
from modules.correlation_analyzer import CorrelationAnalyzer
from modules.forecasting_engine import ForecastingEngine
from modules.visualizations import Visualizations
from config.sla_config import SLA_THRESHOLDS, CATEGORY_NAMES

# Page configuration
st.set_page_config(
    page_title="Azure Performance Analyzer",
    page_icon="📊",
    layout="wide",
    initial_sidebar_state="expanded"
)

# Custom CSS
st.markdown("""
<style>
    .main-header {
        font-size: 3rem;
        font-weight: bold;
        color: #667eea;
        text-align: center;
        margin-bottom: 1rem;
    }
    .sub-header {
        font-size: 1.5rem;
        color: #555;
        text-align: center;
        margin-bottom: 2rem;
    }
    .metric-card {
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        padding: 1.5rem;
        border-radius: 10px;
        color: white;
        text-align: center;
    }
    .stAlert {
        border-radius: 10px;
    }
</style>
""", unsafe_allow_html=True)


class PerformanceAnalyzerApp:
    """Main application class"""

    def __init__(self):
        self.data_parser = DataParser()
        self.outlier_detector = OutlierDetector()
        self.correlation_analyzer = CorrelationAnalyzer()
        self.forecasting_engine = ForecastingEngine()
        self.visualizations = Visualizations()

        # Initialize session state
        if 'data' not in st.session_state:
            st.session_state.data = None
        if 'metadata' not in st.session_state:
            st.session_state.metadata = None
        if 'outliers' not in st.session_state:
            st.session_state.outliers = None
        if 'correlations' not in st.session_state:
            st.session_state.correlations = None
        if 'forecast' not in st.session_state:
            st.session_state.forecast = None
        if 'analysis_complete' not in st.session_state:
            st.session_state.analysis_complete = False

    def run(self):
        """Main application flow"""
        # Header
        st.markdown('<div class="main-header">📊 Azure Performance Analyzer</div>', unsafe_allow_html=True)
        st.markdown('<div class="sub-header">Specialized Server Observability & Performance Analytics</div>', unsafe_allow_html=True)

        # Sidebar
        self.render_sidebar()

        # Main content
        if not st.session_state.analysis_complete:
            self.render_upload_section()
        else:
            self.render_dashboard()

    def render_sidebar(self):
        """Render sidebar with navigation and controls"""
        with st.sidebar:
            st.image("https://via.placeholder.com/200x80/667eea/ffffff?text=Azure+Analytics", use_column_width=True)

            st.markdown("## Navigation")

            if st.session_state.analysis_complete:
                page = st.radio(
                    "Select View",
                    ["📊 Dashboard", "📈 Outlier Analysis", "🎯 Bottlenecks",
                     "🔮 Forecasting", "💡 Insights", "📥 Export"],
                    label_visibility="collapsed"
                )
                st.session_state.current_page = page
            else:
                st.info("Upload data to begin analysis")

            st.markdown("---")

            # Configuration section
            with st.expander("⚙️ Configuration"):
                st.markdown("### SLA Thresholds")
                for category, config in SLA_THRESHOLDS.items():
                    if isinstance(config, dict) and 'threshold' in config:
                        st.caption(f"**{CATEGORY_NAMES.get(category, category)}**: {config['threshold']} {config['unit']}")

            st.markdown("---")

            # About section
            with st.expander("ℹ️ About"):
                st.markdown("""
                **Azure Performance Analyzer v2.0**

                Specialized data analytics agent for:
                - SLA monitoring
                - Performance analysis
                - Bottleneck identification
                - Trend forecasting

                Built with Python & Streamlit
                """)

            if st.session_state.analysis_complete:
                st.markdown("---")
                if st.button("🔄 New Analysis", use_container_width=True):
                    self.reset_analysis()

    def render_upload_section(self):
        """Render file upload and analysis section"""
        st.markdown("## 📁 Upload Performance Data")

        uploaded_files = st.file_uploader(
            "Upload CSV or Excel files containing performance metrics",
            type=['csv', 'xlsx', 'xls'],
            accept_multiple_files=True,
            help="You can upload multiple files. All data will be combined for analysis."
        )

        if uploaded_files:
            st.success(f"✅ {len(uploaded_files)} file(s) uploaded")

            # Show uploaded files
            with st.expander("📋 View Uploaded Files"):
                for file in uploaded_files:
                    st.write(f"- {file.name} ({file.size / 1024:.2f} KB)")

            # Analyze button
            if st.button("🚀 Start Analysis", type="primary", use_container_width=True):
                self.perform_analysis(uploaded_files)
        else:
            # Show sample data info
            st.info("💡 **Tip**: Upload CSV/Excel files with columns like: timestamp, service, operation, duration, traceid")

            st.markdown("### Expected Data Format")
            st.code("""
timestamp,service,operation,duration,status
2024-01-15 10:00:00,SQL,GetData,150,success
2024-01-15 10:00:01,API,/api/quote,1200,success
2024-01-15 10:00:02,Redis,cache_get,55,success
            """, language="csv")

    def perform_analysis(self, uploaded_files):
        """Perform complete analysis on uploaded files"""
        with st.spinner("🔄 Analyzing performance data..."):
            # Parse data
            progress_bar = st.progress(0)
            st.write("📥 Parsing files...")
            progress_bar.progress(20)

            df, metadata = self.data_parser.parse_files(uploaded_files)

            if df.empty:
                st.error("❌ No valid data found in uploaded files")
                return

            st.session_state.data = df
            st.session_state.metadata = metadata

            # Detect outliers
            st.write("🔍 Detecting SLA violations...")
            progress_bar.progress(40)
            outliers = self.outlier_detector.detect_outliers(df)
            st.session_state.outliers = outliers

            # Correlation analysis
            st.write("🔗 Analyzing correlations...")
            progress_bar.progress(60)
            correlations = self.correlation_analyzer.analyze(df, outliers)
            st.session_state.correlations = correlations

            # Forecasting
            st.write("🔮 Generating forecast...")
            progress_bar.progress(80)
            forecast = self.forecasting_engine.forecast(df, outliers)
            st.session_state.forecast = forecast

            progress_bar.progress(100)
            st.success("✅ Analysis complete!")

            st.session_state.analysis_complete = True
            st.rerun()

    def render_dashboard(self):
        """Render main dashboard"""
        page = st.session_state.get('current_page', '📊 Dashboard')

        if page == "📊 Dashboard":
            self.render_overview_page()
        elif page == "📈 Outlier Analysis":
            self.render_outlier_page()
        elif page == "🎯 Bottlenecks":
            self.render_bottleneck_page()
        elif page == "🔮 Forecasting":
            self.render_forecasting_page()
        elif page == "💡 Insights":
            self.render_insights_page()
        elif page == "📥 Export":
            self.render_export_page()

    def render_overview_page(self):
        """Render overview dashboard"""
        st.markdown("## 📊 Performance Overview")

        summary = st.session_state.outliers['summary']
        metadata = st.session_state.metadata

        # Key metrics
        col1, col2, col3, col4 = st.columns(4)

        with col1:
            st.metric(
                "Total Operations",
                f"{summary['total_records']:,}",
                help="Total number of operations analyzed"
            )

        with col2:
            st.metric(
                "SLA Violations",
                f"{summary['total_outliers']:,}",
                f"{summary['outlier_percentage']:.2f}%",
                delta_color="inverse"
            )

        with col3:
            bottlenecks_count = len(st.session_state.correlations['bottlenecks'])
            st.metric(
                "Bottleneck Services",
                bottlenecks_count,
                help="Services causing the most performance issues"
            )

        with col4:
            critical_count = len([i for i in st.session_state.correlations['insights']
                                 if i['priority'] == 'CRITICAL'])
            st.metric(
                "Critical Issues",
                critical_count,
                help="Issues requiring immediate attention"
            )

        st.markdown("---")

        # Charts
        col1, col2 = st.columns(2)

        with col1:
            fig = self.visualizations.create_outliers_by_category_chart(st.session_state.outliers)
            st.plotly_chart(fig, use_container_width=True)

        with col2:
            fig = self.visualizations.create_compliance_chart(st.session_state.outliers)
            st.plotly_chart(fig, use_container_width=True)

        # Performance distribution
        fig = self.visualizations.create_performance_distribution_chart(st.session_state.outliers)
        st.plotly_chart(fig, use_container_width=True)

        # Timeline
        fig = self.visualizations.create_timeline_chart(
            st.session_state.data,
            st.session_state.outliers
        )
        st.plotly_chart(fig, use_container_width=True)

    def render_outlier_page(self):
        """Render outlier analysis page"""
        st.markdown("## 📈 SLA Outlier Analysis")

        outliers = st.session_state.outliers
        summary = outliers['summary']

        # Category selector
        categories = list(summary['categories'].keys())
        selected_category = st.selectbox(
            "Select Category",
            ["All Categories"] + [CATEGORY_NAMES.get(cat, cat) for cat in categories]
        )

        # Show outlier table
        if selected_category == "All Categories":
            df_outliers = self.outlier_detector.get_outliers_dataframe(outliers)
        else:
            # Find category key
            category_key = next((k for k, v in CATEGORY_NAMES.items() if v == selected_category), None)
            df_outliers = self.outlier_detector.get_outliers_dataframe(outliers, category_key)

        if not df_outliers.empty:
            st.dataframe(
                df_outliers,
                use_container_width=True,
                height=500
            )

            # Download button
            csv = df_outliers.to_csv(index=False).encode('utf-8')
            st.download_button(
                "📥 Download Outliers CSV",
                csv,
                "outliers.csv",
                "text/csv",
                key='download-outliers'
            )
        else:
            st.info("No outliers found for selected category")

        # Category statistics
        st.markdown("### 📊 Category Statistics")
        stats_df = pd.DataFrame(summary['categories']).T
        stats_df.index = [CATEGORY_NAMES.get(idx, idx) for idx in stats_df.index]
        st.dataframe(stats_df, use_container_width=True)

    def render_bottleneck_page(self):
        """Render bottleneck analysis page"""
        st.markdown("## 🎯 Bottleneck Analysis")

        bottlenecks = st.session_state.correlations['bottlenecks']

        if not bottlenecks:
            st.info("No bottlenecks identified")
            return

        # Chart
        fig = self.visualizations.create_bottlenecks_chart(bottlenecks)
        st.plotly_chart(fig, use_container_width=True)

        # Heatmap
        fig = self.visualizations.create_service_heatmap(bottlenecks)
        st.plotly_chart(fig, use_container_width=True)

        # Bottleneck details
        st.markdown("### 🔍 Bottleneck Details")

        for i, bottleneck in enumerate(bottlenecks[:5], 1):
            with st.expander(f"#{i} - {bottleneck['service']} (Severity: {bottleneck['severity']:.1f})"):
                col1, col2, col3 = st.columns(3)
                with col1:
                    st.metric("Outlier Count", bottleneck['outlier_count'])
                with col2:
                    st.metric("Avg Impact", f"{bottleneck['avg_impact']:.2f} ms")
                with col3:
                    st.metric("Total Impact", f"{bottleneck['total_impact']:.2f} ms")

    def render_forecasting_page(self):
        """Render forecasting page"""
        st.markdown("## 🔮 SLA Forecasting & Trends")

        forecast = st.session_state.forecast

        # Summary metrics
        col1, col2, col3, col4 = st.columns(4)

        with col1:
            st.metric("Current Rate", f"{forecast['current_outlier_rate']:.2f}%")

        with col2:
            delta = forecast['predicted_outlier_rate'] - forecast['current_outlier_rate']
            st.metric(
                "Predicted Rate",
                f"{forecast['predicted_outlier_rate']:.2f}%",
                f"{delta:+.2f}%",
                delta_color="inverse"
            )

        with col3:
            st.metric("Trend", forecast['trend'].title())

        with col4:
            st.metric("Confidence", f"{forecast['confidence']:.0f}%")

        # Trend chart
        fig = self.visualizations.create_trends_chart(forecast)
        st.plotly_chart(fig, use_container_width=True)

        # Category forecasts
        st.markdown("### 📊 Category Forecasts")
        fig = self.visualizations.create_category_forecast_chart(forecast['category_forecasts'])
        st.plotly_chart(fig, use_container_width=True)

        # Recommendations
        st.markdown("### 💡 Forecast Recommendations")
        for rec in forecast['recommendations']:
            if rec['priority'] == 'CRITICAL':
                st.error(f"**{rec['title']}**\n\n{rec['description']}")
            elif rec['priority'] == 'HIGH':
                st.warning(f"**{rec['title']}**\n\n{rec['description']}")
            else:
                st.info(f"**{rec['title']}**\n\n{rec['description']}")

            with st.expander("Recommended Actions"):
                for action in rec['actions']:
                    st.write(f"- {action}")

    def render_insights_page(self):
        """Render insights and recommendations page"""
        st.markdown("## 💡 Insights & Recommendations")

        insights = st.session_state.correlations['insights']

        if not insights:
            st.info("No insights generated")
            return

        # Group by priority
        critical = [i for i in insights if i['priority'] == 'CRITICAL']
        high = [i for i in insights if i['priority'] == 'HIGH']
        medium = [i for i in insights if i['priority'] == 'MEDIUM']

        # Critical insights
        if critical:
            st.markdown("### 🚨 Critical Issues")
            for insight in critical:
                st.error(f"**{insight['title']}**")
                st.write(f"*{insight['category']}*")
                st.write(insight['description'])
                st.write(f"**Recommendation:** {insight['recommendation']}")
                st.markdown("---")

        # High priority
        if high:
            st.markdown("### ⚠️ High Priority Items")
            for insight in high:
                st.warning(f"**{insight['title']}**")
                st.write(f"*{insight['category']}*")
                st.write(insight['description'])
                st.write(f"**Recommendation:** {insight['recommendation']}")
                st.markdown("---")

        # Medium priority
        if medium:
            st.markdown("### 📌 Medium Priority Items")
            for insight in medium:
                st.info(f"**{insight['title']}**")
                st.write(f"*{insight['category']}*")
                st.write(insight['description'])
                st.write(f"**Recommendation:** {insight['recommendation']}")
                st.markdown("---")

    def render_export_page(self):
        """Render export page"""
        st.markdown("## 📥 Export Analysis Results")

        st.markdown("""
        Export your analysis results in various formats for further processing,
        reporting, or integration with other tools.
        """)

        col1, col2 = st.columns(2)

        with col1:
            st.markdown("### 📊 JSON Export")
            st.write("Complete analysis data in JSON format")

            export_data = {
                'metadata': st.session_state.metadata,
                'summary': st.session_state.outliers['summary'],
                'outliers': {k: v for k, v in st.session_state.outliers.items() if k != 'summary'},
                'correlations': st.session_state.correlations,
                'forecast': st.session_state.forecast
            }

            # Convert to JSON string
            json_str = json.dumps(export_data, indent=2, default=str)

            st.download_button(
                "📥 Download JSON",
                json_str,
                f"analysis_{datetime.now().strftime('%Y%m%d_%H%M%S')}.json",
                "application/json",
                use_container_width=True
            )

        with col2:
            st.markdown("### 📄 CSV Exports")
            st.write("Export specific datasets as CSV")

            # Outliers CSV
            df_outliers = self.outlier_detector.get_outliers_dataframe(st.session_state.outliers)
            if not df_outliers.empty:
                csv_outliers = df_outliers.to_csv(index=False).encode('utf-8')
                st.download_button(
                    "📥 Download Outliers CSV",
                    csv_outliers,
                    f"outliers_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv",
                    "text/csv",
                    use_container_width=True
                )

            # Bottlenecks CSV
            df_bottlenecks = pd.DataFrame(st.session_state.correlations['bottlenecks'])
            if not df_bottlenecks.empty:
                csv_bottlenecks = df_bottlenecks.to_csv(index=False).encode('utf-8')
                st.download_button(
                    "📥 Download Bottlenecks CSV",
                    csv_bottlenecks,
                    f"bottlenecks_{datetime.now().strftime('%Y%m%d_%H%M%S')}.csv",
                    "text/csv",
                    use_container_width=True
                )

    def reset_analysis(self):
        """Reset analysis and return to upload screen"""
        st.session_state.data = None
        st.session_state.metadata = None
        st.session_state.outliers = None
        st.session_state.correlations = None
        st.session_state.forecast = None
        st.session_state.analysis_complete = False
        st.rerun()


def main():
    """Application entry point"""
    app = PerformanceAnalyzerApp()
    app.run()


if __name__ == "__main__":
    main()
