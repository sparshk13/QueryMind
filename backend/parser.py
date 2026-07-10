import pandas as pd
import sqlite3
import io
from typing import Tuple, List, Dict, Any


SQLITE_TYPE_MAP = {
    "int64": "INTEGER",
    "float64": "REAL",
    "object": "TEXT",
    "bool": "INTEGER",
    "datetime64[ns]": "TEXT",
}


def infer_type(series: pd.Series) -> str:
    """Infer SQLite type from pandas series dtype."""
    dtype = str(series.dtype)
    return SQLITE_TYPE_MAP.get(dtype, "TEXT")


def load_csv(file_bytes: bytes) -> Tuple[sqlite3.Connection, List[Dict[str, Any]], int]:
    """
    Load a CSV file into an in-memory SQLite database.
    Returns: (connection, schema, row_count)
    """
    df = pd.read_csv(io.BytesIO(file_bytes))
    
    conn = sqlite3.connect(":memory:")
    df.to_sql("data", conn, if_exists="replace", index=False)
    
    schema = [
        {
            "name": col,
            "type": infer_type(df[col]),
            "sample": str(df[col].dropna().iloc[0]) if not df[col].dropna().empty else ""
        }
        for col in df.columns
    ]
    
    return conn, schema, len(df)
