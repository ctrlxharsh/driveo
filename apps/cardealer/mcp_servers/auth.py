"""
Better-Auth Authentication & Session Verification for MCP servers
"""

import time
import sqlite3
from typing import Dict, Any, Optional
from .db import get_db_connection

def verify_better_auth_session(session_token: str, db_path: str = None) -> Optional[Dict[str, Any]]:
    """
    Validates a session_token against the Better-Auth session & user tables in SQLite.
    Returns user details dictionary if valid, or None if invalid/expired.
    """
    if not session_token:
        return None
    conn = get_db_connection(db_path)
    try:
        now_ms = int(time.time() * 1000)
        cursor = conn.cursor()
        cursor.execute("""
            SELECT s.id AS session_id, s.userId AS user_id, s.expiresAt, u.name, u.email, u.role
            FROM session s
            JOIN user u ON s.userId = u.id
            WHERE s.token = ? AND s.expiresAt > ?
        """, (session_token, now_ms))
        row = cursor.fetchone()
        return dict(row) if row else None
    finally:
        conn.close()
