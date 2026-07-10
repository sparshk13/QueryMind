# QueryMind Quick Start Guide

## Servers Status

Both servers are currently running:

```
Frontend: http://localhost:5173
Backend:  http://localhost:8000
```

## Testing the Application

### Option 1: Manual Browser Testing

1. Open http://localhost:5173
2. Upload `backend/sample_orders.csv`
3. Ask a question like:
   - "Show me total revenue by region"
   - "What is the average order value?"
   - "How many shipped orders?"
4. View results with SQL optimization details

### Option 2: Automated Testing

Run the test suite from the backend directory:

```bash
cd backend
source venv/bin/activate

# Run component flow tests
python test_flow.py

# Run API integration tests
python test_integration.py
```

## API Endpoints

### Upload CSV
```bash
curl -X POST http://localhost:8000/upload \
  -F "file=@backend/sample_orders.csv"
```

Response includes:
- `session_id`: Unique session identifier
- `table_name`: "data"
- `row_count`: Number of rows (10 for sample)
- `columns`: Array of column definitions

### Get Session Info
```bash
curl http://localhost:8000/session/{session_id}
```

### Query
```bash
curl -X POST http://localhost:8000/query \
  -H "Content-Type: application/json" \
  -d '{
    "session_id": "<session_id>",
    "question": "Show me total revenue by region"
  }'
```

Response includes:
- `results`: Query result rows
- `row_count`: Number of result rows
- `sql.original`: Original SQL from LLM
- `sql.optimized`: Optimized SQL
- `optimizations_applied`: List of applied optimizations
- `timing`: Breakdown (llm_ms, optimizer_ms, execution_ms)

## Architecture

```
Frontend (React/Vite)
        ↓
Proxy: /upload, /query, /session
        ↓
Backend (FastAPI)
    ├── CSV Parser → SQLite
    ├── LLM Translator (OpenRouter)
    ├── Query Optimizer
    │   ├── Predicate Pushdown
    │   ├── Column Pruning
    │   └── Join Reordering
    └── SQLite Executor
```

## Sample Data

Table: `data` (10 rows)
```
order_id | customer_name | amount | status  | order_date | region
1        | Alice         | 500.0  | shipped | 2024-01-15 | North
2        | Bob           | 1500.0 | pending | 2024-01-16 | South
3        | Carol         | 200.0  | shipped | 2024-01-17 | North
...
```

## Configuration

### Backend (.env)
- `OPENROUTER_API_KEY`: LLM API key (get from openrouter.ai)
- `ALLOWED_ORIGINS`: CORS allowed origins
- `MAX_FILE_SIZE_MB`: Upload limit
- `SESSION_TTL_HOURS`: Session expiry

### Frontend (.env.local)
- `VITE_API_URL=http://localhost:8000`

## Troubleshooting

### "Session not found" error
- Make sure to use the correct session_id from the upload response
- Sessions expire after 2 hours (configurable)

### LLM translation fails
- Ensure OPENROUTER_API_KEY is set in backend/.env
- Check API key validity at openrouter.ai
- Run `test_flow.py` with mock LLM for testing

### CORS errors
- Check ALLOWED_ORIGINS in backend/.env
- Frontend proxy is configured in vite.config.ts

### Frontend not updating
- Vite has hot-reload enabled; changes auto-apply
- Check browser console for errors

## Development

### Backend changes
- Auto-reloads with uvicorn --reload
- Check terminal for errors
- Test with: `python test_flow.py`

### Frontend changes
- Auto-reloads with Vite HMR
- Check browser console for errors
- TypeScript errors shown in terminal

## Stopping Servers

When done testing:

```bash
# From the IDE or terminal, Ctrl+C to stop either server
# Or manually kill the processes

# Find and kill backend (port 8000)
lsof -i :8000 | grep LISTEN | awk '{print $2}' | xargs kill

# Find and kill frontend (port 5173)
lsof -i :5173 | grep LISTEN | awk '{print $2}' | xargs kill
```

## Next Steps

1. ✅ Both servers running
2. ✅ Tests passing
3. 👉 **Open http://localhost:5173 and try the UI**
4. Upload sample CSV
5. Ask a question about the data
6. See the magic happen!

---

For detailed test results, see: `TEST_RESULTS.md`
