import React from 'react';

interface Props {
  type: string;
  className?: string;
}

export const TypeBadge: React.FC<Props> = ({ type }) => {
  const getColor = () => {
    switch (type) {
      case 'INTEGER': return 'var(--sql-number)';
      case 'REAL': return 'var(--sql-function)';
      case 'TEXT': return 'var(--sql-string)';
      default: return 'var(--text-muted)';
    }
  };

  return (
    <span style={{ fontSize: '10px', fontWeight: 500, padding: '2px 6px', borderRadius: 'var(--radius-xs)', backgroundColor: 'var(--bg-elevated)', color: getColor(), fontFamily: 'JetBrains Mono' }}>
      {type}
    </span>
  );
};

export default TypeBadge;
