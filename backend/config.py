"""Configuration for P16 Monitor."""

import os

# InfluxDB settings
INFLUXDB_URL = os.getenv("INFLUXDB_URL", "http://localhost:8086")
INFLUXDB_TOKEN = os.getenv("INFLUXDB_TOKEN", "p16-monitor-token")
INFLUXDB_ORG = os.getenv("INFLUXDB_ORG", "p16")
INFLUXDB_BUCKET = os.getenv("INFLUXDB_BUCKET", "metrics")

# Polling settings
POLL_INTERVAL = int(os.getenv("POLL_INTERVAL", "10"))  # seconds

# Database
DATABASE_PATH = os.getenv("DATABASE_PATH", "/app/data/servers.db")
