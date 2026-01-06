"""P16 Monitor - FastAPI backend application."""

import asyncio
import logging
from contextlib import asynccontextmanager
from typing import List, Dict, Any

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from models import Server, ServerCreate, ServerStatus
from database import init_db, get_servers, get_server, create_server, delete_server
from poller import polling_loop, get_latest_metrics
from influx import get_metrics_store

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler."""
    # Startup
    logger.info("Starting P16 Monitor...")
    await init_db()

    # Start polling loop in background
    polling_task = asyncio.create_task(polling_loop())

    yield

    # Shutdown
    polling_task.cancel()
    try:
        await polling_task
    except asyncio.CancelledError:
        pass

    # Close InfluxDB connection
    store = get_metrics_store()
    store.close()


app = FastAPI(
    title="P16 Monitor",
    description="Monitoring dashboard for P16 GPU servers",
    version="1.0.0",
    lifespan=lifespan,
)

# Enable CORS for frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    """Root endpoint."""
    return {
        "name": "P16 Monitor",
        "version": "1.0.0",
        "docs": "/docs",
    }


@app.get("/api/servers", response_model=List[ServerStatus])
async def list_servers():
    """Get all servers with their latest status."""
    servers = await get_servers()

    result = []
    for server in servers:
        cached = get_latest_metrics(server.id)
        result.append(ServerStatus(
            server=server,
            metrics=cached.get("metrics") if cached else None,
            error=cached.get("error") if cached else None,
        ))

    return result


@app.post("/api/servers", response_model=Server)
async def add_server(server: ServerCreate):
    """Add a new server to monitor."""
    return await create_server(server)


@app.delete("/api/servers/{server_id}")
async def remove_server(server_id: int):
    """Remove a server."""
    success = await delete_server(server_id)
    if not success:
        raise HTTPException(status_code=404, detail="Server not found")
    return {"status": "deleted"}


@app.get("/api/servers/{server_id}", response_model=ServerStatus)
async def get_server_details(server_id: int):
    """Get detailed status for a server."""
    server = await get_server(server_id)
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")

    cached = get_latest_metrics(server_id)
    return ServerStatus(
        server=server,
        metrics=cached.get("metrics") if cached else None,
        error=cached.get("error") if cached else None,
    )


@app.get("/api/servers/{server_id}/metrics")
async def get_server_metrics(server_id: int):
    """Get latest metrics for a server."""
    server = await get_server(server_id)
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")

    cached = get_latest_metrics(server_id)
    if cached and cached.get("metrics"):
        return cached["metrics"]

    return {"error": cached.get("error") if cached else "No data available"}


@app.get("/api/servers/{server_id}/history")
async def get_server_history(server_id: int, range: str = "1h"):
    """Get historical metrics for a server.

    Args:
        server_id: Server ID
        range: Time range - 1h, 24h, 7d, or 30d
    """
    server = await get_server(server_id)
    if not server:
        raise HTTPException(status_code=404, detail="Server not found")

    if range not in ["1h", "24h", "7d", "30d"]:
        raise HTTPException(status_code=400, detail="Invalid range. Use 1h, 24h, 7d, or 30d")

    store = get_metrics_store()
    history = store.get_server_history(server_id, range)

    return {
        "server_id": server_id,
        "range": range,
        "metrics": history,
    }


@app.get("/api/health")
async def health():
    """Health check endpoint."""
    return {"status": "healthy"}
