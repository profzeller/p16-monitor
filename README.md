# P16 Monitor

> Part of the [P16 GPU Server](https://github.com/profzeller/p16-server-setup) ecosystem

Web dashboard for monitoring P16 GPU server fleet. Displays real-time metrics, historical charts, and service health for all your GPU servers.

## Features

- Fleet overview dashboard
- Per-server detailed view
- Real-time GPU metrics (temp, VRAM, utilization)
- Service health monitoring (Ollama, vLLM, Chatterbox, ComfyUI, Video)
- Historical charts (1h / 24h / 7d / 30d)
- Browser notifications when services go down
- InfluxDB for metrics storage

## Quick Start

```bash
git clone https://github.com/profzeller/p16-monitor.git
cd p16-monitor
docker compose up -d
```

Then open http://localhost:3000

## Architecture

```
┌─────────────────────────────────────┐
│  p16-monitor (this repo)            │
│  ┌───────────┐  ┌───────────────┐   │
│  │ Frontend  │  │ Backend       │   │
│  │ :3000     │◄─┤ :8000         │   │
│  │ React     │  │ FastAPI       │   │
│  └───────────┘  └───────┬───────┘   │
│                         │           │
│                 ┌───────▼───────┐   │
│                 │ InfluxDB      │   │
│                 │ :8086         │   │
│                 └───────────────┘   │
└──────────────────────┬──────────────┘
                       │ polls every 10-30s
                       ▼
         ┌─────────────────────────┐
         │  GPU Servers            │
         │  p16-agent :9100        │
         └─────────────────────────┘
```

## Requirements

- Docker & Docker Compose
- GPU servers running p16-agent

## Configuration

### Add a server

```bash
curl -X POST http://localhost:8000/api/servers \
  -H "Content-Type: application/json" \
  -d '{"name": "gpu-server-01", "ip": "192.168.1.100", "port": 9100}'
```

Or use the web UI to add servers.

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `POLL_INTERVAL` | 10 | Seconds between polling each server |
| `INFLUXDB_URL` | http://influxdb:8086 | InfluxDB connection URL |
| `INFLUXDB_ORG` | p16 | InfluxDB organization |
| `INFLUXDB_BUCKET` | metrics | InfluxDB bucket for metrics |

## Ports

- `3000` - Web dashboard
- `8000` - Backend API
- `8086` - InfluxDB (internal)

## API Endpoints

### GET /api/servers
List all configured servers with latest status.

### POST /api/servers
Add a new server to monitor.

### DELETE /api/servers/{id}
Remove a server.

### GET /api/servers/{id}/metrics
Get latest metrics for a server.

### GET /api/servers/{id}/history?range=1h
Get historical metrics (1h, 24h, 7d, 30d).

## License

MIT
