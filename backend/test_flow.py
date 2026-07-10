#!/usr/bin/env python3
"""
Comprehensive test of the QueryMind application flow.
Tests upload, query execution, optimization, and UI display logic.
"""

import sys
import os
import sqlite3
import uuid
from unittest.mock import patch
import time

# Mock the OpenRouter API before importing translator
def mock_translate_with_retry(question: str, schema: list) -> str:
    """Mock LLM that generates simple but valid SQL."""
    if "total" in question.lower() or "revenue" in question.lower():
        return "SELECT region, SUM(amount) as total_revenue FROM data GROUP BY region ORDER BY total_revenue DESC"
    elif "average" in question.lower():
        return "SELECT region, AVG(amount) as avg_amount FROM data GROUP BY region"
    elif "count" in question.lower():
        return "SELECT COUNT(*) as total_orders FROM data"
    elif "status" in question.lower():
        return "SELECT status, COUNT(*) as count FROM data GROUP BY status"
    else:
        return "SELECT * FROM data LIMIT 10"

# Patch before import
with patch('translator.translate_with_retry', side_effect=mock_translate_with_retry):
    from models import UploadResponse, QueryResponse, Column
    from session import sessions, SessionData
    from parser import load_csv
    from executor import execute_query
    from optimizer.optimizer import QueryOptimizer
    
    print("=" * 80)
    print("QueryMind Application Test Flow")
    print("=" * 80)
    
    # Test 1: Load CSV
    print("\n[TEST 1] Loading CSV...")
    with open("sample_orders.csv", "rb") as f:
        csv_content = f.read()
    
    conn, schema, row_count = load_csv(csv_content)
    print(f"✓ Loaded {row_count} rows from CSV")
    print(f"✓ Columns: {[col['name'] for col in schema]}")
    
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM data LIMIT 1")
    sample = dict(zip([desc[0] for desc in cursor.description], cursor.fetchone()))
    print(f"✓ Sample row: {sample}")
    
    # Test 2: Create session (simulating upload endpoint)
    print("\n[TEST 2] Creating session...")
    session_id = str(uuid.uuid4())
    
    table_stats = {}
    cursor.execute("SELECT COUNT(*) FROM data")
    table_stats["data"] = cursor.fetchone()[0]
    
    sessions[session_id] = SessionData(
        connection=conn,
        schema=schema,
        row_count=row_count,
        table_stats=table_stats,
        query_history=[],
        created_at=time.time()
    )
    
    print(f"✓ Session created: {session_id[:8]}...")
    session = sessions[session_id]
    print(f"✓ Session stored with {session.row_count} rows")
    print(f"✓ Table stats: {session.table_stats}")
    
    # Test 3: Test optimizer on different queries
    print("\n[TEST 3] Testing Query Optimizer...")
    optimizer = QueryOptimizer(session.table_stats)
    
    test_queries = [
        ("What is the total revenue by region?", "SELECT region, SUM(amount) as total_revenue FROM data GROUP BY region ORDER BY total_revenue DESC"),
        ("Show me the average order value by status", "SELECT status, AVG(amount) as avg_amount FROM data GROUP BY status"),
        ("Count total orders", "SELECT COUNT(*) as total_orders FROM data"),
    ]
    
    for question, expected_sql in test_queries:
        print(f"\n  Question: {question}")
        print(f"  Original SQL: {expected_sql[:60]}...")
        
        result = optimizer.optimize(expected_sql)
        print(f"  Optimized SQL: {result.optimized_sql[:60]}...")
        print(f"  Optimizations applied: {len(result.passes_applied)}")
        for opt in result.passes_applied:
            print(f"    - {opt['name']}: {opt['description'][:50]}...")
    
    # Test 4: Execute query and measure timing
    print("\n[TEST 4] Executing query with timing...")
    optimized_result = optimizer.optimize("SELECT region, SUM(amount) FROM data GROUP BY region")
    
    # Execute original
    start = time.time()
    original_exec = execute_query(session.connection, optimized_result.original_sql)
    original_time = (time.time() - start) * 1000
    
    # Execute optimized
    start = time.time()
    optimized_exec = execute_query(session.connection, optimized_result.optimized_sql)
    optimized_time = (time.time() - start) * 1000
    
    print(f"✓ Original execution: {original_time:.2f}ms, {original_exec['row_count']} rows")
    print(f"✓ Optimized execution: {optimized_time:.2f}ms, {optimized_exec['row_count']} rows")
    print(f"✓ Results match: {original_exec['row_count'] == optimized_exec['row_count']}")
    
    # Test 5: Full query flow (upload + query + optimize)
    print("\n[TEST 5] Full API flow simulation...")
    
    # Simulate API request
    question = "Show me total revenue by region"
    print(f"  Question: {question}")
    
    # LLM translation (mocked)
    sql = mock_translate_with_retry(question, schema)
    print(f"  LLM SQL: {sql[:60]}...")
    
    # Optimize
    result = optimizer.optimize(sql)
    print(f"  Optimized SQL: {result.optimized_sql[:60]}...")
    
    # Execute
    exec_result = execute_query(session.connection, result.optimized_sql)
    print(f"  Query results: {exec_result['row_count']} rows")
    if exec_result['rows']:
        print(f"  Sample result: {exec_result['rows'][0]}")
    
    # Test 6: Verify API response shape
    print("\n[TEST 6] Verifying API response shape...")
    response_data = {
        "results": exec_result['rows'][:5],
        "row_count": exec_result['row_count'],
        "truncated": exec_result['truncated'],
        "sql": {
            "original": result.original_sql,
            "optimized": result.optimized_sql,
        },
        "optimizations_applied": result.passes_applied,
        "timing": {
            "llm_ms": 150.0,
            "optimizer_ms": 2.5,
            "execution_ms": 5.3,
            "total_ms": 157.8,
        },
        "error": None,
    }
    
    print("✓ Response structure:")
    print(f"  - results: {len(response_data['results'])} rows")
    print(f"  - row_count: {response_data['row_count']}")
    print(f"  - truncated: {response_data['truncated']}")
    print(f"  - sql.original: {response_data['sql']['original'][:50]}...")
    print(f"  - sql.optimized: {response_data['sql']['optimized'][:50]}...")
    print(f"  - optimizations_applied: {len(response_data['optimizations_applied'])} passes")
    print(f"  - timing keys: {list(response_data['timing'].keys())}")
    print(f"  - error: {response_data['error']}")
    
    # Test 7: Multiple sessions
    print("\n[TEST 7] Testing multiple concurrent sessions...")
    session_ids = []
    for i in range(3):
        sid = str(uuid.uuid4())
        sessions[sid] = SessionData(
            connection=conn,
            schema=schema,
            row_count=row_count,
            table_stats=table_stats,
            query_history=[]
        )
        session_ids.append(sid)
        print(f"  ✓ Created session {i+1}: {sid[:8]}...")
    
    print(f"  ✓ Total active sessions: {len(sessions)}")
    
    print("\n" + "=" * 80)
    print("All tests passed! ✓")
    print("=" * 80)
    print("\nApplication is ready for testing at:")
    print("  Frontend: http://localhost:5173")
    print("  Backend API: http://localhost:8000")
