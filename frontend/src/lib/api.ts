import axios from 'axios';
import type { UploadResponse, QueryResponse, SessionInfo } from './types';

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

  getSession: async (sessionId: string): Promise<SessionInfo> => {
    const { data } = await axios.get<SessionInfo>(`${BASE}/session/${sessionId}`);
    return data;
  },
};
