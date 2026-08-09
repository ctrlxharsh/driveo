"""
Database utility for MCP servers
"""

import os
import sqlite3

def get_db_path() -> str:
    env_db = os.getenv('DB_PATH')
    if env_db and os.path.exists(env_db):
        return env_db
    # Handle resolving path from root or subpackage
    base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    target = os.path.join(base_dir, 'car_database.sqlite')
    if os.path.exists(target):
        return target
    parent_target = os.path.abspath(os.path.join(base_dir, '..', '..', 'services', 'car-scraper', 'car_database.sqlite'))
    if os.path.exists(parent_target):
        return parent_target
    return 'car_database.sqlite'

def get_db_connection(db_path: str = None) -> sqlite3.Connection:
    path = db_path or get_db_path()
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    return conn
