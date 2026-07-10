import React from 'react';
import type { Optimization } from '../lib/types';

interface Props {
  optimizations: Optimization[];
}

export const OptimizationBadges: React.FC<Props> = ({ optimizations }) => {
  if (optimizations.length === 0) {
    return (
      <span style={{ fontSize: '11px', color: 'var(--text-muted)' }}>No optimizations</span>
    );
  }

  return (
    <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
      {optimizations.map((opt) => (
        <div
          key={opt.name}
          title={opt.description}
          style={{ display: 'inline-flex', alignItems: 'center', padding: 'var(--space-1) var(--space-3)', borderRadius: 'var(--radius-xs)', fontSize: '11px', fontWeight: 500, backgroundColor: 'var(--success-dim)', color: 'var(--success)', border: '1px solid var(--success-border)', cursor: 'help' }}
        >
          {opt.name}
        </div>
      ))}
    </div>
  );
};

export default OptimizationBadges;
