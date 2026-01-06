"""Background poller for server metrics."""

import asyncio
import logging
from typing import Dict, Any, Optional

import httpx

from config import POLL_INTERVAL
from database import get_servers, update_server_status
from influx import get_metrics_store

logger = logging.getLogger(__name__)

# In-memory cache of latest metrics per server
latest_metrics: Dict[int, Dict[str, Any]] = {}


async def poll_server(server_id: int, server_name: str, ip: str, port: int) -> Optional[Dict[str, Any]]:
    """Poll a single server for metrics.

    Returns:
        Metrics dict if successful, None if failed
    """
    url = f"http://{ip}:{port}/metrics"

    try:
        async with httpx.AsyncClient() as client:
            response = await client.get(url, timeout=10)

            if response.status_code == 200:
                metrics = response.json()

                # Update status
                await update_server_status(server_id, "healthy")

                # Save to InfluxDB
                store = get_metrics_store()
                store.save_metrics(server_id, server_name, metrics)

                # Cache latest metrics
                latest_metrics[server_id] = {
                    "metrics": metrics,
                    "error": None,
                }

                return metrics
            else:
                logger.warning(f"Server {server_name} returned status {response.status_code}")
                await update_server_status(server_id, "unhealthy")
                latest_metrics[server_id] = {
                    "metrics": None,
                    "error": f"HTTP {response.status_code}",
                }
                return None

    except httpx.ConnectError:
        logger.warning(f"Server {server_name} is offline (connection refused)")
        await update_server_status(server_id, "offline")
        latest_metrics[server_id] = {
            "metrics": None,
            "error": "Connection refused",
        }
        return None

    except httpx.TimeoutException:
        logger.warning(f"Server {server_name} timed out")
        await update_server_status(server_id, "unhealthy")
        latest_metrics[server_id] = {
            "metrics": None,
            "error": "Timeout",
        }
        return None

    except Exception as e:
        logger.error(f"Error polling server {server_name}: {e}")
        await update_server_status(server_id, "error")
        latest_metrics[server_id] = {
            "metrics": None,
            "error": str(e),
        }
        return None


async def poll_all_servers():
    """Poll all configured servers."""
    servers = await get_servers()

    if not servers:
        logger.debug("No servers configured")
        return

    tasks = [
        poll_server(s.id, s.name, s.ip, s.port)
        for s in servers
    ]

    await asyncio.gather(*tasks, return_exceptions=True)


async def polling_loop():
    """Background polling loop."""
    logger.info(f"Starting polling loop with interval {POLL_INTERVAL}s")

    while True:
        try:
            await poll_all_servers()
        except Exception as e:
            logger.error(f"Error in polling loop: {e}")

        await asyncio.sleep(POLL_INTERVAL)


def get_latest_metrics(server_id: int) -> Optional[Dict[str, Any]]:
    """Get latest cached metrics for a server."""
    return latest_metrics.get(server_id)
