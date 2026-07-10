import React from 'react';
import { SqlBlock } from './SqlBlock';
import { OptimizationBadges } from './OptimizationBadges';
import { TimingBar } from './TimingBar';
import type { Optimization } from '../lib/types';

interface Props {
  original: string;
  optimized: string;
  optimizations: Optimization[];
  timing: {
    llm_ms: number;
    optimizer_ms: number;
    execution_ms: number;
    total_ms: number;
  };
}

export const SqlDiff: React.FC<Props> = ({ original, optimized, optimizations, timing }) => {
  const isChanged = original.trim() !== optimized.trim();

  return (
    <div style={{ backgroundColor: 'var(--bg-surface)', borderTop: '1px solid var(--border)', padding: 'var(--space-4)', maxHeight: '50%', overflow: 'auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-4)' }}>
        <h3 style={{ fontSize: '14px', fontWeight: 500, color: 'var(--text-primary)' }}>Query Optimization</h3>
        <OptimizationBadges optimizations={optimizations} />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
        <SqlBlock sql={original} label="Original SQL" isOptimized={false} isChanged={isChanged} />
        <SqlBlock sql={optimized} label="Optimized SQL" isOptimized={true} isChanged={isChanged} />
      </div>

      <TimingBar timing={timing} />
    </div>
  );
};

export default SqlDiff;
