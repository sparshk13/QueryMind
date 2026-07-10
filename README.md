# QueryMind

Talk to your data in plain English. QueryMind lets you upload a CSV and ask questions about it using natural language. Under the hood, it uses an LLM to translate your questions to SQL, and a hand-built query optimizer to make those queries fast.

## Features

- **Natural language querying**: Ask questions in plain English
- **Visible optimizer**: See the original AI-generated SQL and the optimized version side by side
- **Real engineering depth**: Hand-built optimizer with predicate pushdown, column pruning, and join reordering
- **Zero cost to run**: All AI via OpenRouter free tier

## Demo

Run the app locally and upload a sample CSV file like this:

```csv
order_id,customer_name,amount,status,order_date
1,Alice,500.0,shipped,2024-01-15
2,Bob,1500.0,pending,2024-01-16
3,Carol,200.0,shipped,2024-01-17
```

Then ask questions like:
- "Show me the top 5 customers by total spending"
- "What's the average order amount?"
- "How many orders are pending?"

## Tech Stack

**Frontend**: React + TypeScript + Vite + Custom CSS  
**Backend**: Python + FastAPI  
**Database**: SQLite in-memory  
**AI**: OpenRouter (free tier)  
**Optimizer**: sqlglot

## Setup

### Prerequisites

- Python 3.10+
- Node.js 18+
- An OpenRouter API key (free)

### Backend Setup

```bash
cd backend
pip install -r requirements.txt
cp .env.example .env
# Add your OPENROUTER_API_KEY to .env
# Get a free key at: openrouter.ai/keys
uvicorn main:app --reload --port 8000
```

### Frontend Setup

```bash
cd frontend
npm install
cp .env.local.example .env.local
# Edit .env.local to set your backend URL
npm run dev
```

### Environment Variables

**Backend (`.env`)**:
```
OPENROUTER_API_KEY=sk-or-...
ALLOWED_ORIGINS=http://localhost:5173
MAX_FILE_SIZE_MB=10
SESSION_TTL_HOURS=2
```

**Frontend (`.env.local`)**:
```
VITE_API_URL=http://localhost:8000
```

## Development

### Backend Tests

```bash
cd backend
pytest tests/ -v
```

### Frontend Tests

```bash
cd frontend
npm run test
npm run typecheck
```

## Architecture

```
Browser (React + TS)
       │
       │  HTTP/JSON (REST)
       ▼
FastAPI Backend (Python)
       ├── Schema Parser      (pandas → SQLite)
       ├── AI Translator      (OpenRouter → free Gemini Flash)
       ├── Query Optimizer    (sqlglot AST)
       │   ├── Predicate Pushdown
       │   ├── Column Pruning
       │   └── Join Reordering
       └── Query Executor     (sqlite3)
              │
              ▼
       SQLite :memory:
```

## License

MIT
