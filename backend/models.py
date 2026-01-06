"""Pydantic models for P16 Monitor."""

from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel


class ServerCreate(BaseModel):
    """Request model for creating a server."""
    name: str
    ip: str
    port: int = 9100


class Server(BaseModel):
    """Server configuration."""
    id: int
    name: str
    ip: str
    port: int
    created_at: datetime
    last_seen: Optional[datetime] = None
    status: str = "unknown"  # healthy, unhealthy, offline


class ServerStatus(BaseModel):
    """Full server status with metrics."""
    server: Server
    metrics: Optional[Dict[str, Any]] = None
    error: Optional[str] = None


class SystemMetrics(BaseModel):
    """System metrics from agent."""
    cpu_percent: float
    memory_used_gb: float
    memory_total_gb: float
    memory_percent: float
    disk_used_gb: float
    disk_total_gb: float
    disk_percent: float
    uptime_seconds: int


class GpuMetrics(BaseModel):
    """GPU metrics from agent."""
    name: str
    driver_version: str
    temperature_c: int
    utilization_percent: int
    memory_used_gb: float
    memory_total_gb: float
    memory_percent: Optional[float] = None
    power_draw_w: Optional[float] = None
    power_limit_w: Optional[float] = None


class ServiceStatus(BaseModel):
    """Individual service status."""
    name: str
    port: int
    status: str
    installed: bool
    container_status: Optional[str] = None
    response_time_ms: Optional[int] = None
    uptime_seconds: Optional[int] = None
    details: Optional[Dict[str, Any]] = None


class MetricsResponse(BaseModel):
    """Full metrics response from agent."""
    timestamp: datetime
    hostname: str
    ip: str
    system: SystemMetrics
    gpu: Optional[GpuMetrics] = None
    services: List[ServiceStatus]


class HistoryPoint(BaseModel):
    """Single point in history."""
    timestamp: datetime
    value: float


class HistoryResponse(BaseModel):
    """Historical metrics response."""
    server_id: int
    range: str
    metrics: Dict[str, List[HistoryPoint]]
