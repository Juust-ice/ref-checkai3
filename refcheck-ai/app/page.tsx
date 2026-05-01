'use client';

import { useState, useRef, useCallback } from 'react';
import UploadZone from '@/components/UploadZone';
import AnalysisResult from '@/components/AnalysisResult';
import LoadingState from '@/components/LoadingState';
import Header from '@/components/Header';

export type AppState = 'idle' | 'loading' | 'result' | 'error';

export interface AnalysisResponse {
  verdict: 'VALID_CALL' | 'INVALID_CALL' | 'INCONCLUSIVE';
  raw_output: string;
  pitch_frame?: number;
  count_before?: string;
  count_after?: string;
  called_as?: 'strike' | 'ball';
  ball_in_zone?: boolean;
  confidence?: number;
  details?: string;
}

export default function Home() {
  const [appState, setAppState] = useState<AppState>('idle');
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [fileName, setFileName] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  const handleUpload = useCallback(async (file: File) => {
    setFileName(file.name);
    setAppState('loading');
    setResult(null);
    setErrorMsg('');

    abortRef.current = new AbortController();

    const formData = new FormData();
    formData.append('video', file);

    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        body: formData,
        signal: abortRef.current.signal,
      });

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: 'Server error' }));
        throw new Error(err.error || `HTTP ${res.status}`);
      }

      const data: AnalysisResponse = await res.json();
      setResult(data);
      setAppState('result');
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setErrorMsg(err instanceof Error ? err.message : 'Analysis failed');
      setAppState('error');
    }
  }, []);

  const handleReset = () => {
    abortRef.current?.abort();
    setAppState('idle');
    setResult(null);
    setErrorMsg('');
    setFileName('');
  };

  return (
    <div className="app-shell">
      <Header />
      <main className="main-content">
        {appState === 'idle' && (
          <UploadZone onUpload={handleUpload} />
        )}
        {appState === 'loading' && (
          <LoadingState fileName={fileName} onCancel={handleReset} />
        )}
        {appState === 'result' && result && (
          <AnalysisResult result={result} fileName={fileName} onReset={handleReset} />
        )}
        {appState === 'error' && (
          <div className="error-view">
            <div className="error-icon">⚠</div>
            <h2 className="error-title">Analysis Failed</h2>
            <p className="error-msg">{errorMsg}</p>
            <button className="btn-primary" onClick={handleReset}>Try Again</button>
          </div>
        )}
      </main>
    </div>
  );
}
