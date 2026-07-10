import React from 'react';
import { SchemaPreview } from './SchemaPreview';
import { QueryHistory } from './QueryHistory';
import type { Column, QueryHistoryItem } from '../lib/types';

interface Props {
  columns: Column[];
  history: QueryHistoryItem[];
  activeQuestion: string | null;
  onSelectQuery: (question: string) => void;
}

export const Sidebar: React.FC<Props> = ({ columns, history, activeQuestion, onSelectQuery }) => {
  return (
    <div style={{ width: '196px', backgroundColor: 'var(--bg-surface)', borderRight: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', overflowY: 'auto' }}>
      <SchemaPreview columns={columns} />
      <QueryHistory history={history} activeQuestion={activeQuestion} onSelect={onSelectQuery} />
    </div>
  );
};

export default Sidebar;
