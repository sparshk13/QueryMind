from dataclasses import dataclass, field
from typing import Dict, List, Any
import sqlite3
import time


@dataclass
class SessionData:
    connection: sqlite3.Connection
    schema: List[Dict[str, Any]]
    row_count: int
    table_stats: Dict[str, int]
    query_history: List[Dict[str, Any]] = field(default_factory=list)
    created_at: float = field(default_factory=time.time)


sessions: Dict[str, SessionData] = {}


def cleanup_expired_sessions(max_age_hours: float = 2.0) -> None:
    """Remove sessions older than max_age_hours."""
    current_time = time.time()
    expired = [
        session_id
        for session_id, session in sessions.items()
        if (current_time - session.created_at) > (max_age_hours * 3600)
    ]
    for session_id in expired:
        session = sessions.pop(session_id)
        session.connection.close()


def get_session(session_id: str) -> SessionData:
    """Get a session by ID, or raise KeyError if not found."""
    if session_id not in sessions:
        raise KeyError(f"Session {session_id} not found")
    return sessions[session_id]
