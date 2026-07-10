export interface Column {
  name: string;
  type: 'INTEGER' | 'REAL' | 'TEXT';
  sample: string;
}

export interface UploadResponse {
  session_id: string;
  table_name: string;
  row_count: number;
  columns: Column[];
}

export interface Optimization {
  name: string;
  description: string;
}

export interface QueryResponse {
  results: Record<string, unknown>[];
  row_count: number;
  truncated: boolean;
  sql: {
    original: string;
    optimized: string;
  };
  optimizations_applied: Optimization[];
  timing: {
    llm_ms: number;
    optimizer_ms: number;
    execution_ms: number;
    total_ms: number;
  };
  error: string | null;
}

export interface QueryHistoryItem {
  question: string;
  timestamp: number;
  row_count: number;
  timing_ms: number;
}

export interface SessionInfo {
  session_id: string;
  table_name: string;
  row_count: number;
  columns: Column[];
  query_history_count: number;
}
