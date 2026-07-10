import React from 'react';
import type { QueryHistoryItem } from '../lib/types';

interface Props {
  history: QueryHistoryItem[];
  activeQuestion: string | null;
  onSelect: (question: string) => void;
}

export const QueryHistory: React.FC<Props> = ({ history, activeQuestion, onSelect }) => {
  if (history.length === 0) {
    return (
      <div style={{ padding: 'var(--space-3)', color: 'var(--text-muted)', fontSize: '12px', textAlign: 'center' }}>
        No history
      </div>
    );
  }

  return (
    <div style={{ flex: 1, overflow: 'auto', borderTop: '1px solid var(--border-subtle)' }}>
      <p style={{ fontSize: '11px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', padding: 'var(--space-3)', paddingBottom: 'var(--space-2)' }}>Recent</p>
      <div style={{ display: 'flex', flexDirection: 'column' }}>
        {history.map((item, i) => (
          <button
            key={i}
            onClick={() => onSelect(item.question)}
            style={{ padding: 'var(--space-2) var(--space-3)', textAlign: 'left', fontSize: '12px', color: 'var(--text-primary)', backgroundColor: activeQuestion === item.question ? 'var(--accent-dim)' : 'transparent', borderLeft: activeQuestion === item.question ? '2px solid var(--accent)' : '2px solid transparent', cursor: 'pointer', border: 'none', width: '100%', transition: 'all 100ms var(--ease-out)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}
          >
            {item.question}
          </button>
        ))}
      </div>
    </div>
  );
};

export default QueryHistory;
