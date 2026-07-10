from pydantic import BaseModel
from typing import List, Optional, Dict, Any


class Column(BaseModel):
    name: str
    type: str
    sample: str


class UploadResponse(BaseModel):
    session_id: str
    table_name: str
    row_count: int
    columns: List[Column]


class Optimization(BaseModel):
    name: str
    description: str


class Timing(BaseModel):
    llm_ms: float
    optimizer_ms: float
    execution_ms: float
    total_ms: float


class QueryRequest(BaseModel):
    session_id: str
    question: str


class QueryResponse(BaseModel):
    results: List[Dict[str, Any]]
    row_count: int
    truncated: bool
    sql: Dict[str, str]
    optimizations_applied: List[Optimization]
    timing: Timing
    error: Optional[str] = None


class SessionInfo(BaseModel):
    session_id: str
    table_name: str
    row_count: int
    columns: List[Column]
    query_history_count: int
