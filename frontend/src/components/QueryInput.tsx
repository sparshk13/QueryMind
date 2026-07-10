import React, { useState, useRef, useEffect } from 'react';

interface Props {
  onQuery: (question: string) => void;
  isLoading: boolean;
  placeholder?: string;
}

export const QueryInput: React.FC<Props> = ({ onQuery, isLoading, placeholder = 'Ask a question about your data...' }) => {
  const [question, setQuestion] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleSubmit = () => {
    if (question.trim() && !isLoading) {
      onQuery(question);
      setQuestion('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <div style={{ padding: 'var(--space-4)', borderBottom: '1px solid var(--border)', backgroundColor: 'var(--bg-surface)', display: 'flex', gap: 'var(--space-2)' }}>
      <input
        ref={inputRef}
        type="text"
        value={question}
        onChange={(e) => setQuestion(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder={placeholder}
        disabled={isLoading}
        style={{ flex: 1, padding: '10px var(--space-4)', border: '1px solid var(--border)', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-input)', color: 'var(--text-primary)', fontFamily: 'inherit', fontSize: '14px', outline: 'none', transition: 'border-color 100ms var(--ease-out)', borderColor: 'var(--border)', opacity: isLoading ? 0.6 : 1, cursor: isLoading ? 'not-allowed' : 'text' }}
        onFocus={(e) => e.currentTarget.style.borderColor = 'var(--accent)'}
        onBlur={(e) => e.currentTarget.style.borderColor = 'var(--border)'}
      />
      <button
        onClick={handleSubmit}
        disabled={isLoading || !question.trim()}
        style={{ padding: 'var(--space-2) var(--space-4)', backgroundColor: 'var(--accent)', color: 'var(--text-inverse)', border: 'none', borderRadius: 'var(--radius-sm)', fontWeight: 500, cursor: isLoading || !question.trim() ? 'not-allowed' : 'pointer', opacity: isLoading || !question.trim() ? 0.5 : 1, transition: 'background-color 100ms var(--ease-out)' }}
        onMouseEnter={(e) => { if (!isLoading && question.trim()) e.currentTarget.style.backgroundColor = 'var(--accent-hover)'; }}
        onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = 'var(--accent)'; }}
      >
        {isLoading ? 'Loading...' : 'Send'}
      </button>
    </div>
  );
};

export default QueryInput;
