import { useState, useCallback } from 'react';
import { api } from '../lib/api';
import type { UploadResponse, QueryHistoryItem } from '../lib/types';

interface UseSessionReturn {
  session: UploadResponse | null;
  history: QueryHistoryItem[];
  isLoading: boolean;
  uploadFile: (file: File) => Promise<void>;
  clearSession: () => void;
}

export function useSession(): UseSessionReturn {
  const [session, setSession] = useState<UploadResponse | null>(null);
  const [history, setHistory] = useState<QueryHistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const uploadFile = useCallback(async (file: File) => {
    setIsLoading(true);
    try {
      const data = await api.upload(file);
      setSession(data);
      setHistory([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const clearSession = useCallback(() => {
    setSession(null);
    setHistory([]);
  }, []);

  return {
    session,
    history,
    isLoading,
    uploadFile,
    clearSession,
  };
}
