import { useState, useCallback } from 'react';
import { useSession } from './hooks/useSession';
import { useQuery } from './hooks/useQuery';
import { TopBar } from './components/TopBar';
import { Sidebar } from './components/Sidebar';
import { QueryInput } from './components/QueryInput';
import { ResultsTable } from './components/ResultsTable';
import { LoadingSkeleton } from './components/LoadingSkeleton';
import { SqlDiff } from './components/SqlDiff';
import { UploadZone } from './components/UploadZone';

function App() {
  const { session, history, isLoading, uploadFile, clearSession } = useSession();
  const [activeQuestion, setActiveQuestion] = useState<string | null>(null);

  // Always create query hook
  const query = useQuery(session?.session_id || '');

  const handleFileSelect = useCallback(
    async (file: File) => {
      await uploadFile(file);
      setActiveQuestion(null);
    },
    [uploadFile]
  );

  const handleQuery = useCallback(
    async (question: string) => {
      if (!session?.session_id) return;
      setActiveQuestion(question);
      await query.query(question);
    },
    [session, query]
  );

  const handleSelectQuery = useCallback(
    (question: string) => {
      if (session?.session_id) {
        setActiveQuestion(question);
        query.query(question);
      }
    },
    [session, query]
  );

  // Upload screen
  if (!session) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100vh', backgroundColor: 'var(--bg-base)' }} className="font-inter">
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-6)', maxWidth: '480px', width: '100%', padding: 'var(--space-4)' }}>
          <div style={{ textAlign: 'center' }}>
            <h1 style={{ fontSize: '24px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: 'var(--space-2)' }}>QueryMind</h1>
            <p style={{ color: 'var(--text-secondary)' }}>Talk to your data in plain English</p>
          </div>

          <UploadZone onFileSelect={handleFileSelect} isLoading={isLoading} />

          {query?.error && (
            <div style={{ color: 'var(--error)', fontSize: '12px', backgroundColor: 'var(--error-dim)', padding: 'var(--space-3)', borderRadius: 'var(--radius-sm)' }}>
              {query.error}
            </div>
          )}
        </div>
      </div>
    );
  }

  // Main query screen
  const hasResults = query.response && !query.response.error && query.response.results.length > 0;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100vh', backgroundColor: 'var(--bg-base)' }} className="font-inter">
      <TopBar filename={session.table_name} rowCount={session.row_count} onClear={() => clearSession()} />

      <div style={{ flex: 1, overflow: 'hidden', display: 'flex' }}>
        <Sidebar
          columns={session.columns}
          history={history}
          activeQuestion={activeQuestion}
          onSelectQuery={handleSelectQuery}
        />

        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <QueryInput onQuery={handleQuery} isLoading={query.isLoading || false} />

          <div style={{ flex: 1, overflowY: 'auto', backgroundColor: 'var(--bg-base)' }}>
            {query.isLoading ? (
              <LoadingSkeleton />
            ) : hasResults ? (
              <ResultsTable
                results={query.response!.results}
                columns={Object.keys(query.response!.results[0] || {})}
                truncated={query.response!.truncated}
                rowCount={query.response!.row_count}
              />
            ) : (
              <div style={{ padding: 'var(--space-8)', textAlign: 'center', color: 'var(--text-secondary)' }}>
                Ask a question to get started
              </div>
            )}
          </div>

          {query.response && (
            <SqlDiff
              original={query.response.sql.original}
              optimized={query.response.sql.optimized}
              optimizations={query.response.optimizations_applied}
              timing={query.response.timing}
            />
          )}

          {query.error && !query.response && (
            <div style={{ backgroundColor: 'var(--error-dim)', color: 'var(--error)', padding: 'var(--space-4)', fontSize: '12px' }}>
              {query.error}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;
