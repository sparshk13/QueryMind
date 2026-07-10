import React from 'react';

export const LoadingSkeleton: React.FC = () => {
  return (
    <div style={{ padding: 'var(--space-4)', display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} style={{ display: 'flex', gap: 'var(--space-3)' }}>
          <div style={{ width: '37%', height: '12px', backgroundColor: 'var(--bg-surface)', borderRadius: 'var(--radius)', animation: 'pulse 2s infinite', flexShrink: 0 }}></div>
          <div style={{ width: '20%', height: '12px', backgroundColor: 'var(--bg-surface)', borderRadius: 'var(--radius)', animation: 'pulse 2s infinite', flexShrink: 0 }}></div>
          <div style={{ flex: 1, height: '12px', backgroundColor: 'var(--bg-surface)', borderRadius: 'var(--radius)', animation: 'pulse 2s infinite' }}></div>
        </div>
      ))}
    </div>
  );
};

export default LoadingSkeleton;
