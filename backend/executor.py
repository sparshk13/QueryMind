import sqlite3
import time
from typing import Dict, Any, List, Optional


def execute_query(conn: sqlite3.Connection, sql: str, limit: int = 1000) -> Dict[str, Any]:
    """
    Execute SQL against SQLite and return results.
    Returns dict with rows, columns, timing info, and potential error.
    """
    cursor = conn.cursor()
    start = time.perf_counter()

    try:
        cursor.execute(sql)
        rows = cursor.fetchmany(limit + 1)
        elapsed_ms = round((time.perf_counter() - start) * 1000, 1)
        
        truncated = len(rows) > limit
        rows = rows[:limit] if truncated else rows

        # cursor.description contains column names
        if cursor.description:
            columns = [desc[0] for desc in cursor.description]
            result_rows = [dict(zip(columns, row)) for row in rows]
        else:
            columns = []
            result_rows = []

        return {
            "rows": result_rows,
            "columns": columns,
            "row_count": len(result_rows),
            "truncated": truncated,
            "execution_ms": elapsed_ms,
            "error": None
        }
    except sqlite3.Error as e:
        elapsed_ms = round((time.perf_counter() - start) * 1000, 1)
        return {
            "error": str(e),
            "rows": [],
            "columns": [],
            "truncated": False,
            "execution_ms": elapsed_ms,
            "row_count": 0
        }
