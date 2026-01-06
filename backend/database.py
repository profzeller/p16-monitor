"""SQLite database for server configuration."""

import aiosqlite
from datetime import datetime
from typing import List, Optional

from config import DATABASE_PATH
from models import Server, ServerCreate


async def init_db():
    """Initialize the database schema."""
    async with aiosqlite.connect(DATABASE_PATH) as db:
        await db.execute("""
            CREATE TABLE IF NOT EXISTS servers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                ip TEXT NOT NULL,
                port INTEGER NOT NULL DEFAULT 9100,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                last_seen TIMESTAMP,
                status TEXT DEFAULT 'unknown'
            )
        """)
        await db.commit()


async def get_servers() -> List[Server]:
    """Get all configured servers."""
    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT * FROM servers ORDER BY name") as cursor:
            rows = await cursor.fetchall()
            return [
                Server(
                    id=row["id"],
                    name=row["name"],
                    ip=row["ip"],
                    port=row["port"],
                    created_at=datetime.fromisoformat(row["created_at"]) if row["created_at"] else datetime.now(),
                    last_seen=datetime.fromisoformat(row["last_seen"]) if row["last_seen"] else None,
                    status=row["status"] or "unknown",
                )
                for row in rows
            ]


async def get_server(server_id: int) -> Optional[Server]:
    """Get a server by ID."""
    async with aiosqlite.connect(DATABASE_PATH) as db:
        db.row_factory = aiosqlite.Row
        async with db.execute("SELECT * FROM servers WHERE id = ?", (server_id,)) as cursor:
            row = await cursor.fetchone()
            if row:
                return Server(
                    id=row["id"],
                    name=row["name"],
                    ip=row["ip"],
                    port=row["port"],
                    created_at=datetime.fromisoformat(row["created_at"]) if row["created_at"] else datetime.now(),
                    last_seen=datetime.fromisoformat(row["last_seen"]) if row["last_seen"] else None,
                    status=row["status"] or "unknown",
                )
            return None


async def create_server(server: ServerCreate) -> Server:
    """Create a new server."""
    async with aiosqlite.connect(DATABASE_PATH) as db:
        cursor = await db.execute(
            "INSERT INTO servers (name, ip, port) VALUES (?, ?, ?)",
            (server.name, server.ip, server.port)
        )
        await db.commit()

        return Server(
            id=cursor.lastrowid,
            name=server.name,
            ip=server.ip,
            port=server.port,
            created_at=datetime.now(),
            status="unknown",
        )


async def delete_server(server_id: int) -> bool:
    """Delete a server."""
    async with aiosqlite.connect(DATABASE_PATH) as db:
        cursor = await db.execute("DELETE FROM servers WHERE id = ?", (server_id,))
        await db.commit()
        return cursor.rowcount > 0


async def update_server_status(server_id: int, status: str):
    """Update server status and last_seen."""
    async with aiosqlite.connect(DATABASE_PATH) as db:
        await db.execute(
            "UPDATE servers SET status = ?, last_seen = ? WHERE id = ?",
            (status, datetime.now().isoformat(), server_id)
        )
        await db.commit()
