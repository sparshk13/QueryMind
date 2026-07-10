import os
import time
import uuid
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from typing import Optional

from models import (
    UploadResponse, QueryRequest, QueryResponse, Column, Optimization
)
from parser import load_csv
from translator import translate_with_retry
from optimizer.optimizer import QueryOptimizer
from executor import execute_query
from session import sessions, get_session, cleanup_expired_sessions, SessionData

app = FastAPI(title="QueryMind API")

# CORS configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(","),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
async def root():
    return {"message": "QueryMind API"}


@app.post("/upload", response_model=UploadResponse)
async def upload_file(file: UploadFile = File(...)):
    """Upload a CSV file and load it into SQLite."""
    # Check file size (10MB limit)
    file.file.seek(0, 2)
    file_size = file.file.tell()
    max_size = 10 * 1024 * 1024  # 10MB
    if file_size > max_size:
        raise HTTPException(
            status_code=413,
            detail=f"File too large. Maximum size is 10MB."
        )
    file.file.seek(0)
    
    # Read and parse CSV
    try:
        content = await file.read()
        conn, schema, row_count = load_csv(content)
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Invalid CSV file: {str(e)}")
    
    # Create session
    session_id = str(uuid.uuid4())
    
    # Collect table stats for optimizer
    cursor = conn.cursor()
    table_stats = {}
    cursor.execute("SELECT COUNT(*) FROM data")
    table_stats["data"] = cursor.fetchone()[0]
    
    # Store session
    sessions[session_id] = SessionData(
        connection=conn,
        schema=schema,
        row_count=row_count,
        table_stats=table_stats,
        query_history=[],
        created_at=time.time()
    )
    
    return UploadResponse(
        session_id=session_id,
        table_name="data",
        row_count=row_count,
        columns=[Column(name=c["name"], type=c["type"], sample=c["sample"]) for c in schema]
    )


@app.post("/query", response_model=QueryResponse)
async def query_data(request: QueryRequest):
    """Execute a natural language query."""
    # Get session
    try:
        session = get_session(request.session_id)
    except KeyError:
        raise HTTPException(status_code=404, detail="Session not found")
    
    start_time = time.time()
    
    # Step 1: Translate to SQL
    llm_start = time.time()
    try:
        sql = translate_with_retry(request.question, session.schema)
    except ValueError as e:
        return QueryResponse(
            results=[],
            row_count=0,
            truncated=False,
            sql={"original": "", "optimized": ""},
            optimizations_applied=[],
            timing={
                "llm_ms": 0,
                "optimizer_ms": 0,
                "execution_ms": 0,
                "total_ms": round((time.time() - start_time) * 1000, 1)
            },
            error=str(e)
        )
    llm_ms = round((time.time() - llm_start) * 1000, 1)
    
    # Step 2: Optimize SQL
    optimizer_start = time.time()
    optimizer = QueryOptimizer(table_stats=session.table_stats)
    result = optimizer.optimize(sql)
    optimizer_ms = round((time.time() - optimizer_start) * 1000, 1)
    
    # Step 3: Execute SQL
    exec_start = time.time()
    exec_result = execute_query(session.connection, result.optimized_sql)
    execution_ms = round((time.time() - exec_start) * 1000, 1)
    
    # Update session history
    session.query_history.append({
        "question": request.question,
        "timestamp": time.time(),
        "row_count": exec_result["row_count"],
        "timing_ms": llm_ms + optimizer_ms + execution_ms
    })
    
    # Keep only last 10 queries
    session.query_history = session.query_history[-10:]
    
    total_ms = round((time.time() - start_time) * 1000, 1)
    
    if exec_result["error"]:
        return QueryResponse(
            results=[],
            row_count=0,
            truncated=False,
            sql={"original": result.original_sql, "optimized": result.optimized_sql},
            optimizations_applied=result.passes_applied,
            timing={
                "llm_ms": llm_ms,
                "optimizer_ms": optimizer_ms,
                "execution_ms": execution_ms,
                "total_ms": total_ms
            },
            error=exec_result["error"]
        )
    
    return QueryResponse(
        results=exec_result["rows"],
        row_count=exec_result["row_count"],
        truncated=exec_result["truncated"],
        sql={"original": result.original_sql, "optimized": result.optimized_sql},
        optimizations_applied=result.passes_applied,
        timing={
            "llm_ms": llm_ms,
            "optimizer_ms": optimizer_ms,
            "execution_ms": execution_ms,
            "total_ms": total_ms
        },
        error=None
    )


@app.get("/session/{session_id}")
async def get_session_info(session_id: str):
    """Get session metadata."""
    try:
        session = get_session(session_id)
        return {
            "session_id": session_id,
            "table_name": "data",
            "row_count": session.row_count,
            "columns": session.schema,
            "query_history_count": len(session.query_history)
        }
    except KeyError:
        raise HTTPException(status_code=404, detail="Session not found")


# Cleanup task for expired sessions (runs every 30 minutes)
import asyncio
from datetime import datetime


async def cleanup_loop():
    while True:
        await asyncio.sleep(1800)  # 30 minutes
        cleanup_expired_sessions()
        print(f"[{datetime.now()}] Cleaned up expired sessions")


@app.on_event("startup")
async def startup_event():
    # Start cleanup task
    asyncio.create_task(cleanup_loop())
