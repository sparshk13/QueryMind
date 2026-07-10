import React from 'react';

interface Props {
  results: Record<string, unknown>[];
  columns: string[];
  truncated: boolean;
  rowCount: number;
}

export const ResultsTable: React.FC<Props> = ({ results, columns, truncated, rowCount }) => {
  if (results.length === 0) {
    return (
      <div style={{ padding: 'var(--space-8)', textAlign: 'center', color: 'var(--text-muted)' }}>
        No results
      </div>
    );
  }

  return (
    <div style={{ padding: 'var(--space-4)', overflow: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            {columns.map((col) => (
              <th
                key={col}
                style={{ textAlign: 'left', padding: 'var(--space-2) var(--space-4)', fontSize: '11px', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'var(--text-muted)', borderBottom: '1px solid var(--border)', fontFamily: 'JetBrains Mono' }}
              >
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {results.map((row, i) => (
            <tr key={i} style={{ '--row-index': i } as React.CSSProperties}>
              {columns.map((col) => (
                <td
                  key={`${i}-${col}`}
                  style={{ padding: 'var(--space-3) var(--space-4)', fontSize: '13px', borderBottom: '1px solid var(--border-subtle)', color: 'var(--text-primary)', fontFamily: 'JetBrains Mono', textAlign: typeof row[col] === 'number' ? 'right' : 'left' }}
                >
                  {String(row[col] ?? '')}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {truncated && (
        <div style={{ padding: 'var(--space-4)', textAlign: 'center', color: 'var(--text-muted)', fontSize: '12px' }}>
          Showing first {results.length} of {rowCount} rows
        </div>
      )}
    </div>
  );
};

export default ResultsTable;
