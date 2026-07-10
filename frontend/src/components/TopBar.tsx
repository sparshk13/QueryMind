import React from 'react';

interface Props {
  filename: string | null;
  rowCount: number | null;
  onClear?: () => void;
}

export const TopBar: React.FC<Props> = ({ filename, rowCount }) => {
  if (!filename) {
    return null;
  }

  return (
    <div style={{ height: '44px', backgroundColor: 'var(--bg-surface)', borderBottom: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 'var(--space-4)', paddingRight: 'var(--space-4)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-1)', fontWeight: 500, color: 'var(--text-primary)' }}>
        <span style={{ fontFamily: 'Inter' }}>Query</span>
        <span style={{ color: 'var(--accent)' }}>Mind</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-2)' }}>
        <span style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--accent-border)', color: 'var(--accent)', fontFamily: 'JetBrains Mono', fontSize: '10px', paddingLeft: 'var(--space-2)', paddingRight: 'var(--space-2)', paddingTop: 'var(--space-1)', paddingBottom: 'var(--space-1)', borderRadius: 'var(--radius-xs)' }}>
          {filename}
        </span>
        <span style={{ backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)', color: 'var(--text-muted)', fontFamily: 'JetBrains Mono', fontSize: '10px', paddingLeft: 'var(--space-2)', paddingRight: 'var(--space-2)', paddingTop: 'var(--space-1)', paddingBottom: 'var(--space-1)', borderRadius: 'var(--radius-xs)' }}>
          {rowCount?.toLocaleString()} rows
        </span>
      </div>
    </div>
  );
};
