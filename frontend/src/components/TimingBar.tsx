import React from 'react';

interface Props {
  timing: {
    llm_ms: number;
    optimizer_ms: number;
    execution_ms: number;
    total_ms: number;
  };
}

export const TimingBar: React.FC<Props> = ({ timing }) => {
  const formatTime = (ms: number) => `${Math.round(ms)}ms`;
  
  const total = timing.llm_ms + timing.optimizer_ms + timing.execution_ms;
  const llmPercent = (timing.llm_ms / total) * 100;
  const optimizerPercent = (timing.optimizer_ms / total) * 100;
  const executionPercent = (timing.execution_ms / total) * 100;

  return (
    <div style={{ marginTop: 'var(--space-4)' }}>
      <p style={{ fontSize: '12px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: 'var(--space-2)' }}>Timing Breakdown</p>
      
      <div style={{ display: 'flex', height: '24px', borderRadius: 'var(--radius-sm)', overflow: 'hidden', marginBottom: 'var(--space-3)', border: '1px solid var(--border)' }}>
        <div style={{ width: `${llmPercent}%`, backgroundColor: 'var(--sql-keyword)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', color: 'var(--text-inverse)', minWidth: llmPercent > 15 ? 'auto' : 0, overflow: 'hidden' }}>
          {llmPercent > 15 && formatTime(timing.llm_ms)}
        </div>
        <div style={{ width: `${optimizerPercent}%`, backgroundColor: 'var(--sql-function)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', color: 'var(--text-inverse)', minWidth: optimizerPercent > 15 ? 'auto' : 0, overflow: 'hidden' }}>
          {optimizerPercent > 15 && formatTime(timing.optimizer_ms)}
        </div>
        <div style={{ width: `${executionPercent}%`, backgroundColor: 'var(--sql-string)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', color: 'var(--text-inverse)', minWidth: executionPercent > 15 ? 'auto' : 0, overflow: 'hidden' }}>
          {executionPercent > 15 && formatTime(timing.execution_ms)}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-2)', fontSize: '11px' }}>
        <div>
          <p style={{ color: 'var(--text-muted)' }}>LLM</p>
          <p style={{ fontWeight: 500, color: 'var(--sql-keyword)' }}>{formatTime(timing.llm_ms)}</p>
        </div>
        <div>
          <p style={{ color: 'var(--text-muted)' }}>Optimizer</p>
          <p style={{ fontWeight: 500, color: 'var(--sql-function)' }}>{formatTime(timing.optimizer_ms)}</p>
        </div>
        <div>
          <p style={{ color: 'var(--text-muted)' }}>Execution</p>
          <p style={{ fontWeight: 500, color: 'var(--sql-string)' }}>{formatTime(timing.execution_ms)}</p>
        </div>
      </div>

      <p style={{ fontSize: '11px', color: 'var(--text-secondary)', marginTop: 'var(--space-2)' }}>Total: {formatTime(timing.total_ms)}</p>
    </div>
  );
};

export default TimingBar;
