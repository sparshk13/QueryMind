# QueryMind — Technical Design Document

**Version:** 1.1  
**Stack:** React + TypeScript (frontend) · Python + FastAPI (backend) · SQLite in-memory (data) · sqlglot (optimizer) · OpenRouter API (AI — free tier)

---

## 1. System Overview

```
Browser (React + TS)
       │
       │  HTTP/JSON (REST)
       ▼
FastAPI Backend (Python)
       ├── Schema Parser      (pandas → SQLite)
       ├── AI Translator      (OpenRouter → free Gemini Flash)
       ├── Query Optimizer    (sqlglot AST)
       └── Query Executor     (sqlite3)
              │
              ▼
       SQLite :memory:
```

All state is session-local. No database persistence. No auth. One SQLite connection per upload session (stored in a module-level dict keyed by session_id).

---

## 2. Repository Structure

```
querymind/
├── backend/
│   ├── main.py                  # FastAPI app, route definitions
│   ├── parser.py                # CSV → SQLite loader, schema inference
│   ├── translator.py            # LLM prompt builder + OpenRouter API call
│   ├── optimizer/
│   │   ├── __init__.py
│   │   ├── optimizer.py         # QueryOptimizer class (orchestrator)
│   │   ├── predicate_pushdown.py
│   │   ├── column_pruning.py
│   │   └── join_reorder.py
│   ├── executor.py              # SQLite execution + timing
│   ├── session.py               # In-memory session store
│   ├── models.py                # Pydantic request/response models
│   └── requirements.txt
├── frontend/
│   └── src/
│       ├── App.tsx
│       ├── components/
│       │   ├── UploadZone.tsx
│       │   ├── SchemaPreview.tsx
│       │   ├── QueryInput.tsx
│       │   ├── ResultsTable.tsx
│       │   ├── SqlDiff.tsx
│       │   ├── OptimizationBadges.tsx
│       │   ├── TimingBar.tsx
│       │   └── QueryHistory.tsx
│       ├── hooks/
│       │   ├── useQuery.ts
│       │   └── useSession.ts
│       ├── lib/
│       │   ├── api.ts
│       │   └── types.ts
│       └── styles/
│           ├── globals.css
│           └── animations.css
├── AGENTS.md
├── PRD.md
├── RESEARCH.md
├── TECHNICAL.md
├── TESTING.md
├── DESIGN.md
└── README.md
```

---

## 3. Backend Design

### 3.1 API Endpoints

#### `POST /upload`

**Request:** `multipart/form-data` with `file` field

**Response:**
```json
{
  "session_id": "uuid-v4",
  "table_name": "data",
  "row_count": 12450,
  "columns": [
    { "name": "order_id", "type": "INTEGER", "sample": "1001" },
    { "name": "customer_name", "type": "TEXT", "sample": "Acme Corp" },
    { "name": "amount", "type": "REAL", "sample": "500.0" },
    { "name": "order_date", "type": "TEXT", "sample": "2024-01-15" }
  ]
}
```

#### `POST /query`

**Request:**
```json
{
  "session_id": "uuid-v4",
  "question": "Show me the top 5 customers by total spending"
}
```

**Response:**
```json
{
  "results": [
    { "customer_name": "Acme Corp", "total": 84200.50 }
  ],
  "row_count": 5,
  "truncated": false,
  "sql": {
    "original": "SELECT * FROM data ORDER BY amount DESC LIMIT 5",
    "optimized": "SELECT customer_name, SUM(amount) AS total FROM data GROUP BY customer_name ORDER BY total DESC LIMIT 5"
  },
  "optimizations_applied": [
    {
      "name": "Column Pruning",
      "description": "Replaced SELECT * with only the columns needed"
    }
  ],
  "timing": {
    "llm_ms": 1840,
    "optimizer_ms": 12,
    "execution_ms": 38,
    "total_ms": 1890
  },
  "error": null
}
```

#### `GET /session/{session_id}`

Returns current session metadata (schema, query count, history).

---

### 3.2 Session Store (`session.py`)

```python
from dataclasses import dataclass, field
import sqlite3

@dataclass
class SessionData:
    connection: sqlite3.Connection
    schema: list[dict]
    row_count: int
    table_stats: dict
    query_history: list[dict] = field(default_factory=list)

sessions: dict[str, SessionData] = {}
```

Sessions expire after 2 hours via a background `asyncio` cleanup task.

---

### 3.3 Schema Parser (`parser.py`)

```python
import pandas as pd
import sqlite3
import io

SQLITE_TYPE_MAP = {
    "int64":          "INTEGER",
    "float64":        "REAL",
    "object":         "TEXT",
    "bool":           "INTEGER",
    "datetime64[ns]": "TEXT",
}

def load_csv(file_bytes: bytes) -> tuple[sqlite3.Connection, list[dict], int]:
    df = pd.read_csv(io.BytesIO(file_bytes))

    conn = sqlite3.connect(":memory:")
    df.to_sql("data", conn, if_exists="replace", index=False)

    schema = [
        {
            "name":   col,
            "type":   SQLITE_TYPE_MAP.get(str(df[col].dtype), "TEXT"),
            "sample": str(df[col].dropna().iloc[0]) if not df[col].empty else ""
        }
        for col in df.columns
    ]

    return conn, schema, len(df)
```

---

### 3.4 AI Translator (`translator.py`)

Uses OpenRouter's OpenAI-compatible endpoint. Drop-in for any model on OpenRouter — just change the `model` string.

```python
from openai import OpenAI
import sqlglot

# OpenRouter is fully OpenAI-API-compatible.
# Set base_url to OpenRouter and pass your OpenRouter key.
client = OpenAI(
    base_url="https://openrouter.ai/api/v1",
    api_key=os.getenv("OPENROUTER_API_KEY"),
    default_headers={
        "HTTP-Referer": "https://github.com/yourusername/querymind",
        "X-Title": "QueryMind",
    }
)

# Primary model — Gemini Flash is free and fast at SQL generation
MODEL = "google/gemini-2.0-flash-exp:free"

# Fallback if primary is rate-limited
FALLBACK_MODEL = "meta-llama/llama-3.1-8b-instruct:free"

SYSTEM_PROMPT = """You are a SQL expert. Convert the user's English question into a valid SQLite query.

Rules:
- The table is always named: `data`
- Column names are case-sensitive — use them exactly as shown
- Return ONLY the SQL query, nothing else
- No markdown, no backticks, no explanation
- Use standard SQLite syntax only
"""

def build_user_message(question: str, schema: list[dict]) -> str:
    schema_lines = "\n".join(
        f"  - {col['name']} ({col['type']}) — e.g. '{col['sample']}'"
        for col in schema
    )
    return f"""Table: data
Columns:
{schema_lines}

Question: {question}"""


def translate(question: str, schema: list[dict], model: str = MODEL) -> str:
    response = client.chat.completions.create(
        model=model,
        max_tokens=512,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user",   "content": build_user_message(question, schema)},
        ]
    )
    return response.choices[0].message.content.strip()


def translate_with_retry(question: str, schema: list[dict]) -> str:
    """
    Try primary model. If output is not valid SQL, retry once.
    If primary model is unavailable, fall back to secondary.
    """
    for model in [MODEL, FALLBACK_MODEL]:
        try:
            sql = translate(question, schema, model=model)
            sqlglot.parse_one(sql)   # raises if invalid SQL
            return sql
        except sqlglot.errors.ParseError:
            # Got a response but it's not valid SQL — retry with error context
            retry_prompt = (
                f"The SQL you generated was invalid: {sql}\n"
                f"Please return only valid SQLite SQL. No explanation."
            )
            try:
                sql = translate(retry_prompt, schema, model=model)
                sqlglot.parse_one(sql)
                return sql
            except Exception:
                continue   # try fallback model
        except Exception:
            continue       # model unavailable, try fallback

    raise ValueError("Could not generate valid SQL after all retries.")
```

**Switching models:** To use a different free model, change `MODEL` at the top of `translator.py`. All free models on OpenRouter currently:
- `google/gemini-2.0-flash-exp:free`
- `deepseek/deepseek-r1:free`
- `meta-llama/llama-3.1-8b-instruct:free`
- `mistralai/mistral-7b-instruct:free`

---

### 3.5 Query Optimizer (`optimizer/optimizer.py`)

```python
import sqlglot
import sqlglot.expressions as exp
from dataclasses import dataclass

@dataclass
class OptimizationResult:
    original_sql: str
    optimized_sql: str
    passes_applied: list[dict]
    changed: bool

class QueryOptimizer:
    def __init__(self, table_stats: dict = None):
        self.table_stats = table_stats or {}

    def optimize(self, sql: str) -> OptimizationResult:
        original = sql
        passes_applied = []

        try:
            tree = sqlglot.parse_one(sql, dialect="sqlite")
        except Exception:
            return OptimizationResult(sql, sql, [], False)

        tree, p1 = self._predicate_pushdown(tree)
        if p1:
            passes_applied.append({
                "name": "Predicate Pushdown",
                "description": "Moved WHERE filters before JOIN to reduce rows processed"
            })

        tree, p2 = self._column_pruning(tree)
        if p2:
            passes_applied.append({
                "name": "Column Pruning",
                "description": "Replaced SELECT * with only the columns referenced in the query"
            })

        tree, p3 = self._join_reorder(tree)
        if p3:
            passes_applied.append({
                "name": "Join Reordering",
                "description": "Reordered JOINs smallest-table-first to reduce nested loop cost"
            })

        optimized = tree.sql(dialect="sqlite")
        return OptimizationResult(
            original_sql=original,
            optimized_sql=optimized,
            passes_applied=passes_applied,
            changed=original.strip() != optimized.strip()
        )

    def _predicate_pushdown(self, tree):
        from .predicate_pushdown import push_predicates
        return push_predicates(tree)

    def _column_pruning(self, tree):
        from .column_pruning import prune_columns
        return prune_columns(tree)

    def _join_reorder(self, tree):
        from .join_reorder import reorder_joins
        return reorder_joins(tree, self.table_stats)
```

---

### 3.6 Executor (`executor.py`)

```python
import sqlite3
import time

def execute_query(conn: sqlite3.Connection, sql: str, limit: int = 1000) -> dict:
    cursor = conn.cursor()
    start = time.perf_counter()

    try:
        cursor.execute(sql)
        rows = cursor.fetchmany(limit + 1)
    except sqlite3.Error as e:
        return {
            "error": str(e),
            "rows": [],
            "truncated": False,
            "execution_ms": 0
        }
    finally:
        elapsed_ms = round((time.perf_counter() - start) * 1000, 1)

    truncated = len(rows) > limit
    rows = rows[:limit] if truncated else rows

    columns = [desc[0] for desc in cursor.description]
    result_rows = [dict(zip(columns, row)) for row in rows]

    return {
        "rows":         result_rows,
        "columns":      columns,
        "row_count":    len(result_rows),
        "truncated":    truncated,
        "execution_ms": elapsed_ms,
        "error":        None
    }
```

---

## 4. Frontend Design

### 4.1 Component Tree

```
App
├── UploadScreen (no session)
│   └── UploadZone
└── QueryScreen (after upload)
    ├── TopBar
    ├── Sidebar
    │   ├── SchemaPreview
    │   └── QueryHistory
    └── Main
        ├── QueryInput
        ├── ResultsTable  (stagger animation)
        └── SqlDiffPanel  (slides up)
            ├── SqlBlock × 2
            ├── OptimizationBadges
            └── TimingBar
```

### 4.2 API Layer (`lib/api.ts`)

```typescript
import axios from 'axios';
import type { UploadResponse, QueryResponse } from './types';

const BASE = import.meta.env.VITE_API_URL ?? 'http://localhost:8000';

export const api = {
  upload: async (file: File): Promise<UploadResponse> => {
    const form = new FormData();
    form.append('file', file);
    const { data } = await axios.post<UploadResponse>(`${BASE}/upload`, form);
    return data;
  },

  query: async (sessionId: string, question: string): Promise<QueryResponse> => {
    const { data } = await axios.post<QueryResponse>(`${BASE}/query`, {
      session_id: sessionId,
      question,
    });
    return data;
  },
};
```

### 4.3 Types (`lib/types.ts`)

```typescript
export interface Column {
  name:   string;
  type:   'INTEGER' | 'REAL' | 'TEXT';
  sample: string;
}

export interface UploadResponse {
  session_id: string;
  table_name: string;
  row_count:  number;
  columns:    Column[];
}

export interface Optimization {
  name:        string;
  description: string;
}

export interface QueryResponse {
  results:               Record<string, unknown>[];
  row_count:             number;
  truncated:             boolean;
  sql: {
    original:  string;
    optimized: string;
  };
  optimizations_applied: Optimization[];
  timing: {
    llm_ms:       number;
    optimizer_ms: number;
    execution_ms: number;
    total_ms:     number;
  };
  error: string | null;
}

export interface QueryHistoryItem {
  question:  string;
  timestamp: number;
  row_count: number;
  timing_ms: number;
}
```

---

## 5. Environment Variables

### Backend (`.env`)
```
OPENROUTER_API_KEY=sk-or-...
ALLOWED_ORIGINS=http://localhost:5173,https://your-vercel-app.vercel.app
MAX_FILE_SIZE_MB=10
SESSION_TTL_HOURS=2
```

### Frontend (`.env.local`)
```
VITE_API_URL=http://localhost:8000
```

---

## 6. Dependencies

### Backend (`requirements.txt`)
```
fastapi==0.111.0
uvicorn[standard]==0.29.0
python-multipart==0.0.9
pandas==2.2.2
openai==1.35.0
sqlglot==23.12.1
python-dotenv==1.0.1
pydantic==2.7.1
```

Note: `openai` package is used as the HTTP client for OpenRouter — it's OpenAI-API-compatible. No Anthropic SDK needed.

### Frontend (`package.json` key deps)
```json
{
  "dependencies": {
    "react": "^18.3.1",
    "react-dom": "^18.3.1",
    "axios": "^1.7.2",
    "@tanstack/react-table": "^8.17.3",
    "clsx": "^2.1.1"
  },
  "devDependencies": {
    "typescript": "^5.4.5",
    "vite": "^5.2.11",
    "@types/react": "^18.3.3",
    "vitest": "^1.6.0",
    "@testing-library/react": "^16.0.0"
  }
}
```

---

## 7. Deployment

### Backend → Railway
```toml
# railway.toml
[build]
builder = "nixpacks"

[deploy]
startCommand = "uvicorn backend.main:app --host 0.0.0.0 --port $PORT"
```

Set `OPENROUTER_API_KEY` as an environment variable in Railway dashboard.

### Frontend → Vercel
- Connect GitHub repo → Vercel
- Framework preset: `Vite`
- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_URL` = your Railway backend URL

---

## 8. OpenRouter Rate Limit Handling

Free models on OpenRouter have request-per-minute limits. Handle gracefully:

```python
# In translator.py — wrap API call
import time
from openai import RateLimitError

def translate(question: str, schema: list[dict], model: str = MODEL) -> str:
    try:
        response = client.chat.completions.create(
            model=model,
            max_tokens=512,
            messages=[
                {"role": "system", "content": SYSTEM_PROMPT},
                {"role": "user",   "content": build_user_message(question, schema)},
            ]
        )
        return response.choices[0].message.content.strip()
    except RateLimitError:
        # Wait 10 seconds and try the fallback model
        time.sleep(10)
        raise
```

For a personal/demo project you will rarely hit this. It becomes an issue only if you make it publicly available without auth.

---

## 9. Security Notes

- `OPENROUTER_API_KEY` stays server-side only — never in frontend code or git
- File size limited to 10MB before parsing
- SQL execution sandboxed in SQLite — no file access, no `ATTACH DATABASE`
- CORS restricted to known origins via `ALLOWED_ORIGINS` env var
- Session data auto-purged after `SESSION_TTL_HOURS`
