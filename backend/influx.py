"""InfluxDB client for metrics storage."""

from datetime import datetime, timedelta
from typing import Dict, Any, List, Optional
import logging

from influxdb_client import InfluxDBClient, Point
from influxdb_client.client.write_api import SYNCHRONOUS

from config import INFLUXDB_URL, INFLUXDB_TOKEN, INFLUXDB_ORG, INFLUXDB_BUCKET

logger = logging.getLogger(__name__)


class MetricsStore:
    """InfluxDB metrics storage."""

    def __init__(self):
        self.client = InfluxDBClient(
            url=INFLUXDB_URL,
            token=INFLUXDB_TOKEN,
            org=INFLUXDB_ORG,
        )
        self.write_api = self.client.write_api(write_options=SYNCHRONOUS)
        self.query_api = self.client.query_api()
        self.bucket = INFLUXDB_BUCKET
        self.org = INFLUXDB_ORG

    def save_metrics(self, server_id: int, server_name: str, metrics: Dict[str, Any]):
        """Save metrics to InfluxDB.

        Args:
            server_id: Server ID
            server_name: Server name for tagging
            metrics: Full metrics dict from agent
        """
        try:
            points = []

            # System metrics
            if "system" in metrics:
                sys = metrics["system"]
                point = (
                    Point("system_metrics")
                    .tag("server_id", str(server_id))
                    .tag("server_name", server_name)
                    .field("cpu_percent", float(sys.get("cpu_percent", 0)))
                    .field("memory_used_gb", float(sys.get("memory_used_gb", 0)))
                    .field("memory_percent", float(sys.get("memory_percent", 0)))
                    .field("disk_used_gb", float(sys.get("disk_used_gb", 0)))
                    .field("disk_percent", float(sys.get("disk_percent", 0)))
                )
                points.append(point)

            # GPU metrics
            if metrics.get("gpu"):
                gpu = metrics["gpu"]
                point = (
                    Point("gpu_metrics")
                    .tag("server_id", str(server_id))
                    .tag("server_name", server_name)
                    .tag("gpu_name", gpu.get("name", "unknown"))
                    .field("temperature_c", int(gpu.get("temperature_c", 0)))
                    .field("utilization_percent", int(gpu.get("utilization_percent", 0)))
                    .field("memory_used_gb", float(gpu.get("memory_used_gb", 0)))
                    .field("memory_total_gb", float(gpu.get("memory_total_gb", 0)))
                )
                if gpu.get("power_draw_w") is not None:
                    point.field("power_draw_w", float(gpu["power_draw_w"]))
                points.append(point)

            # Service metrics
            for service in metrics.get("services", []):
                healthy = 1 if service.get("status") == "healthy" else 0
                point = (
                    Point("service_metrics")
                    .tag("server_id", str(server_id))
                    .tag("server_name", server_name)
                    .tag("service", service.get("name", "unknown"))
                    .field("healthy", healthy)
                    .field("status", service.get("status", "unknown"))
                )
                if service.get("response_time_ms") is not None:
                    point.field("response_time_ms", int(service["response_time_ms"]))
                points.append(point)

            # Write all points
            self.write_api.write(bucket=self.bucket, org=self.org, record=points)
            logger.debug(f"Saved {len(points)} metrics for server {server_name}")

        except Exception as e:
            logger.error(f"Error saving metrics: {e}")

    def get_history(
        self,
        server_id: int,
        metric_type: str,
        field: str,
        range_str: str = "1h",
    ) -> List[Dict[str, Any]]:
        """Get historical metrics.

        Args:
            server_id: Server ID
            metric_type: Measurement name (system_metrics, gpu_metrics, service_metrics)
            field: Field name to retrieve
            range_str: Time range (1h, 24h, 7d, 30d)

        Returns:
            List of {timestamp, value} dicts
        """
        # Convert range string to InfluxDB format
        range_map = {
            "1h": "-1h",
            "24h": "-24h",
            "7d": "-7d",
            "30d": "-30d",
        }
        influx_range = range_map.get(range_str, "-1h")

        # Determine aggregation window based on range
        window_map = {
            "1h": "1m",
            "24h": "5m",
            "7d": "30m",
            "30d": "2h",
        }
        window = window_map.get(range_str, "1m")

        query = f'''
        from(bucket: "{self.bucket}")
            |> range(start: {influx_range})
            |> filter(fn: (r) => r["_measurement"] == "{metric_type}")
            |> filter(fn: (r) => r["server_id"] == "{server_id}")
            |> filter(fn: (r) => r["_field"] == "{field}")
            |> aggregateWindow(every: {window}, fn: mean, createEmpty: false)
            |> yield(name: "mean")
        '''

        try:
            result = self.query_api.query(query, org=self.org)

            data = []
            for table in result:
                for record in table.records:
                    data.append({
                        "timestamp": record.get_time().isoformat(),
                        "value": record.get_value(),
                    })

            return data

        except Exception as e:
            logger.error(f"Error querying history: {e}")
            return []

    def get_server_history(self, server_id: int, range_str: str = "1h") -> Dict[str, List]:
        """Get all historical metrics for a server.

        Returns dict with keys: cpu, memory, gpu_temp, gpu_util, gpu_vram
        """
        return {
            "cpu": self.get_history(server_id, "system_metrics", "cpu_percent", range_str),
            "memory": self.get_history(server_id, "system_metrics", "memory_percent", range_str),
            "gpu_temp": self.get_history(server_id, "gpu_metrics", "temperature_c", range_str),
            "gpu_util": self.get_history(server_id, "gpu_metrics", "utilization_percent", range_str),
            "gpu_vram": self.get_history(server_id, "gpu_metrics", "memory_used_gb", range_str),
        }

    def close(self):
        """Close the InfluxDB client."""
        self.client.close()


# Global instance
metrics_store: Optional[MetricsStore] = None


def get_metrics_store() -> MetricsStore:
    """Get or create the metrics store instance."""
    global metrics_store
    if metrics_store is None:
        metrics_store = MetricsStore()
    return metrics_store
