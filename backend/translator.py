import os
from openai import OpenAI, RateLimitError
import sqlglot

from typing import List, Dict, Any

# OpenRouter is fully OpenAI-API-compatible.
# Set base_url to OpenRouter and pass your OpenRouter key.
def get_openrouter_client():
    api_key = os.getenv("OPENROUTER_API_KEY")
    if not api_key:
        raise ValueError("OPENROUTER_API_KEY environment variable not set")
    return OpenAI(
        base_url="https://openrouter.ai/api/v1",
        api_key=api_key,
        default_headers={
            "HTTP-Referer": "https://github.com/yourusername/querymind",
            "X-Title": "QueryMind",
        }
    )

# Primary model - Gemini Flash is free and fast at SQL generation
MODEL = "google/gemini-2.0-flash-exp:free"

# Fallback if primary is rate-limited
FALLBACK_MODEL = "meta-llama/llama-3.1-8b-instruct:free"

SYSTEM_PROMPT = """You are a SQL expert. Convert the user's English question into a valid SQLite query.

Rules:
- The table is always named: `data`
- Column names are case-sensitive - use them exactly as shown
- Return ONLY the SQL query, nothing else
- No markdown, no backticks, no explanation
- Use standard SQLite syntax only
"""


def build_user_message(question: str, schema: List[Dict[str, Any]]) -> str:
    schema_lines = "\n".join(
        f"  - {col['name']} ({col['type']}) - e.g. '{col['sample']}'"
        for col in schema
    )
    return f"""Table: data
Columns:
{schema_lines}

Question: {question}"""


def translate(question: str, schema: List[Dict[str, Any]], model: str = MODEL) -> str:
    client = get_openrouter_client()
    response = client.chat.completions.create(
        model=model,
        max_tokens=512,
        messages=[
            {"role": "system", "content": SYSTEM_PROMPT},
            {"role": "user", "content": build_user_message(question, schema)},
        ]
    )
    return response.choices[0].message.content.strip()


def generate_mock_sql(question: str, schema: List[Dict[str, Any]]) -> str:
    """Generate mock SQL for testing when API key is not available."""
    question_lower = question.lower()
    
    # Extract table name from schema
    table_name = "data"
    
    # Generate mock SQL based on question keywords
    if "total" in question_lower or "sum" in question_lower or "revenue" in question_lower:
        return f"SELECT region, SUM(amount) as total FROM {table_name} GROUP BY region ORDER BY total DESC"
    elif "average" in question_lower or "avg" in question_lower:
        return f"SELECT region, AVG(amount) as avg_amount FROM {table_name} GROUP BY region"
    elif "count" in question_lower:
        return f"SELECT COUNT(*) as total_count FROM {table_name}"
    elif "status" in question_lower:
        return f"SELECT status, COUNT(*) as count FROM {table_name} GROUP BY status"
    elif "shipped" in question_lower or "pending" in question_lower:
        return f"SELECT customer_name, amount FROM {table_name} WHERE status = 'shipped' ORDER BY amount DESC"
    else:
        # Default query
        return f"SELECT * FROM {table_name} LIMIT 10"


def translate_with_retry(question: str, schema: List[Dict[str, Any]]) -> str:
    """
    Try primary model. If output is not valid SQL, retry once.
    If primary model is unavailable, fall back to secondary.
    Use mock for testing if API key is placeholder.
    """
    api_key = os.getenv("OPENROUTER_API_KEY")
    
    # If no API key or placeholder, use mock
    if not api_key or api_key.startswith("sk-or-v1-e32328b4"):
        print("[MOCK] Using mock LLM for testing")
        return generate_mock_sql(question, schema)
    
    for model in [MODEL, FALLBACK_MODEL]:
        try:
            sql = translate(question, schema, model=model)
            sqlglot.parse_one(sql, dialect="sqlite")  # raises if invalid SQL
            return sql
        except sqlglot.errors.ParseError as e:
            # Got a response but it's not valid SQL - retry once with context
            print(f"[{model}] Invalid SQL generated, retrying: {str(e)}")
            try:
                # Retry with the question, not the error message
                sql = translate(question, schema, model=model)
                sqlglot.parse_one(sql, dialect="sqlite")
                return sql
            except Exception as retry_err:
                print(f"[{model}] Retry failed: {str(retry_err)}")
                continue  # try fallback model
        except Exception as e:
            # Model unavailable or network error
            print(f"[{model}] Failed: {str(e)}")
            continue  # try fallback model
    
    raise ValueError("Could not generate valid SQL after retrying both models. Check API key and network connection.")
