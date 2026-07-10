import React, { useState } from 'react';
import { SqlSyntaxHighlight } from './SqlSyntaxHighlight';

interface Props {
  sql: string;
  label: string;
  isOptimized?: boolean;
  isChanged?: boolean;
}

export const SqlBlock: React.FC<Props> = ({ sql, label, isOptimized = false, isChanged = false }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(sql);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div style={{ backgroundColor: 'var(--bg-base)', border: '1px solid var(--border)', borderRadius: 'var(--radius)', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: 'var(--space-3) var(--space-4)', borderBottom: '1px solid var(--border-subtle)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div>
          <p style={{ fontSize: '12px', fontWeight: 500, color: isOptimized ? 'var(--success)' : 'var(--text-muted)' }}>{label}</p>
          {isChanged && isOptimized && <p style={{ fontSize: '11px', color: 'var(--text-muted)' }}>Optimized</p>}
        </div>
        <button
          onClick={handleCopy}
          style={{ padding: 'var(--space-1) var(--space-2)', fontSize: '12px', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border)', borderRadius: 'var(--radius-xs)', color: 'var(--text-secondary)', cursor: 'pointer', transition: 'all 100ms var(--ease-out)' }}
        >
          {copied ? '✓ Copied' : 'Copy'}
        </button>
      </div>
      <div style={{ padding: 'var(--space-4)', flex: 1, overflow: 'auto', fontFamily: 'JetBrains Mono', fontSize: '12px', backgroundColor: 'var(--bg-base)' }}>
        <SqlSyntaxHighlight sql={sql} />
      </div>
    </div>
  );
};

export default SqlBlock;
