import { useState, useCallback } from 'react';
import { api } from '../lib/api';
import type { QueryResponse } from '../lib/types';

interface UseQueryReturn {
  isLoading: boolean;
  response: QueryResponse | null;
  error: string | null;
  query: (question: string) => Promise<void>;
  clearResponse: () => void;
}

export function useQuery(sessionId: string): UseQueryReturn {
  const [isLoading, setIsLoading] = useState(false);
  const [response, setResponse] = useState<QueryResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const query = useCallback(async (question: string) => {
    setIsLoading(true);
    setResponse(null);
    setError(null);
    try {
      const data = await api.query(sessionId, question);
      setResponse(data);
      if (data.error) {
        setError(data.error);
      }
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Failed to execute query';
      console.error('Query error:', err);
      setError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  }, [sessionId]);

  const clearResponse = useCallback(() => {
    setResponse(null);
    setError(null);
  }, []);

  return {
    isLoading,
    response,
    error,
    query,
    clearResponse,
  };
}
