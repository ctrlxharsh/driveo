import sqlite3
import os
from typing import List, Dict, Any, Optional
from .config import settings

def get_db_connection():
    db_path = settings.DATABASE_PATH
    if not os.path.exists(db_path):
        # Fallback to local search if directory layout changes
        alt_path = os.path.join(os.getcwd(), "..", "..", "apps", "cardealer", "car_database.sqlite")
        if os.path.exists(alt_path):
            db_path = alt_path
    
    conn = sqlite3.connect(db_path, check_same_thread=False)
    conn.row_factory = sqlite3.Row
    return conn

def execute_query(query: str, params: tuple = ()) -> List[Dict[str, Any]]:
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(query, params)
        rows = cursor.fetchall()
        return [dict(row) for row in rows]
    finally:
        conn.close()

def execute_commit(query: str, params: tuple = ()) -> int:
    conn = get_db_connection()
    try:
        cursor = conn.cursor()
        cursor.execute(query, params)
        conn.commit()
        return cursor.lastrowid
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        conn.close()
