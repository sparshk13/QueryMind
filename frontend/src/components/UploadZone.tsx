import React, { useState, useCallback, useRef } from 'react';

interface Props {
  onFileSelect: (file: File) => void;
  isLoading: boolean;
}

export const UploadZone: React.FC<Props> = ({ onFileSelect, isLoading }) => {
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files?.[0]) {
      onFileSelect(e.dataTransfer.files[0]);
    }
  }, [onFileSelect]);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files?.[0]) {
      onFileSelect(e.target.files[0]);
    }
  }, [onFileSelect]);

  const handleClick = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  return (
    <div
      style={{
        border: `2px dashed ${isDragging ? 'var(--accent)' : 'var(--border)'}`,
        borderRadius: 'var(--radius-lg)',
        padding: 'var(--space-12)',
        textAlign: 'center',
        transition: 'all 100ms var(--ease-out)',
        cursor: isLoading ? 'not-allowed' : 'pointer',
        backgroundColor: isDragging ? 'var(--accent-dim)' : 'var(--bg-surface)'
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={handleClick}
      role="button"
      aria-label="Upload CSV file"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".csv"
        style={{ display: 'none' }}
        onChange={handleFileInput}
        disabled={isLoading}
      />

      {isLoading ? (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'var(--space-4)' }}>
          <div style={{ width: '32px', height: '32px', border: '2px solid var(--accent)', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 0.6s linear infinite' }}></div>
          <p style={{ color: 'var(--text-primary)', fontWeight: 500 }}>Processing file...</p>
        </div>
      ) : (
        <>
          <svg width="28" height="28" viewBox="0 0 28 28" fill="none" style={{ margin: '0 auto var(--space-4)', opacity: 0.5 }}>
            <path d="M14 7V21M14 7L10 11M14 7L18 11M14 21H21C21.5523 21 22 20.5523 22 20V11C22 10.4477 21.5523 10 21 10H7C6.44772 10 6 10.4477 6 11V20C6 20.5523 6.44772 21 7 21H14Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
          </svg>
          <p style={{ fontSize: '18px', fontWeight: 500, color: 'var(--text-primary)', marginBottom: 'var(--space-1)' }}>Drop your CSV here</p>
          <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>or click to browse</p>
          <p style={{ fontSize: '11px', color: 'var(--text-muted)', marginTop: 'var(--space-3)' }}>Up to 10MB</p>
        </>
      )}
    </div>
  );
};
