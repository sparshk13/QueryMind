import React from 'react';
import { TypeBadge } from './TypeBadge';
import type { Column } from '../lib/types';

interface Props {
  columns: Column[];
}

export const SchemaPreview: React.FC<Props> = ({ columns }) => {
  return (
    <div style={{ backgroundColor: 'var(--bg-base)', border: '1px solid var(--border-subtle)', borderRadius: 'var(--radius-sm)', padding: 'var(--space-3)', margin: 'var(--space-2)' }}>
      <p style={{ fontSize: '11px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', marginBottom: 'var(--space-2)' }}>Schema</p>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
        {columns.map((col) => (
          <div key={col.name} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '12px', color: 'var(--text-primary)', fontFamily: 'JetBrains Mono' }}>{col.name}</span>
            <TypeBadge type={col.type} />
          </div>
        ))}
      </div>
    </div>
  );
};

export default SchemaPreview;
