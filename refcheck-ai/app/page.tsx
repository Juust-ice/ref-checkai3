'use client';

import { useState, useRef, useCallback } from 'react';
import UploadZone from '@/components/UploadZone';
import AnalysisResult from '@/components/AnalysisResult';
import LoadingState from '@/components/LoadingState';
import Header from '@/components/Header';

export type AppState = 'idle' | 'loading' | 'result' | 'error';

type BackendFrameResponse = {
  verdict: 'good call' | 'bad call';
  explanation: string;
};

type FrameResult = BackendFrameResponse & {
  frameNumber: number;
};

export interface AnalysisResponse {
  verdict: 'VALID_CALL' | 'INVALID_CALL' | 'INCONCLUSIVE';
  raw_output: string;
  called_as?: 'strike' | 'ball';
  confidence?: number;
  details?: string;
  frame_results?: FrameResult[];
}

async function extractFramesAndAnalyze(
  videoFile: File,
  refCall: 'ball' | 'strike',
  signal: AbortSignal
): Promise<FrameResult[]> {
  const video = document.createElement('video');
  video.src = URL.createObjectURL(videoFile);
  video.muted = true;
  video.playsInline = true;
  video.crossOrigin = 'anonymous';

  await new Promise<void>((resolve, reject) => {
    video.onloadedmetadata = () => resolve();
    video.onerror = () => reject(new Error('Could not load video.'));
  });

  const canvas = document.createElement('canvas');
  canvas.width = video.videoWidth;
  canvas.height = video.videoHeight;

  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Could not create canvas context.');

  const results: FrameResult[] = [];

  await video.play();

  await new Promise<void>((resolve, reject) => {
    const processFrame = async (_now: number, metadata: VideoFrameCallbackMetadata) => {
      try {
        if (signal.aborted) {
          video.pause();
          resolve();
          return;
        }

        const frameNumber = metadata.presentedFrames;

        if (frameNumber % 15 === 0) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

          const blob = await new Promise<Blob | null>((resolveBlob) => {
            canvas.toBlob(resolveBlob, 'image/jpeg', 0.9);
          });

          if (blob) {
            const formData = new FormData();
            formData.append('image', blob, `frame-${frameNumber}.jpg`);
            formData.append('ref_call', refCall);

            const res = await fetch('/api/analyze', {
              method: 'POST',
              body: formData,
              signal,
            });

            const data = await res.json();

            if (!res.ok) {
              throw new Error(data.error || `Frame ${frameNumber} failed.`);
            }

            results.push({
              frameNumber,
              verdict: data.verdict,
              explanation: data.explanation,
            });
          }
        }

        if (!video.ended && !video.paused) {
          video.requestVideoFrameCallback(processFrame);
        } else {
          resolve();
        }
      } catch (err) {
        reject(err);
      }
    };

    video.requestVideoFrameCallback(processFrame);
  });

  URL.revokeObjectURL(video.src);
  return results;
}

export default function Home() {
  const [appState, setAppState] = useState<AppState>('idle');
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [fileName, setFileName] = useState('');
  const abortRef = useRef<AbortController | null>(null);

  const handleUpload = useCallback(async (file: File) => {
    const input = window.prompt('What did the referee call? Type "ball" or "strike".');

    const refCall = input?.trim().toLowerCase();

    if (refCall !== 'ball' && refCall !== 'strike') {
      setErrorMsg('You must enter either "ball" or "strike".');
      setAppState('error');
      return;
    }

    setFileName(file.name);
    setAppState('loading');
    setResult(null);
    setErrorMsg('');

    abortRef.current = new AbortController();

    try {
      const frameResults = await extractFramesAndAnalyze(
        file,
        refCall,
        abortRef.current.signal
      );

      if (frameResults.length === 0) {
        throw new Error('No frames were analyzed from the video.');
      }

      const goodCalls = frameResults.filter((r) => r.verdict === 'good call').length;
      const badCalls = frameResults.filter((r) => r.verdict === 'bad call').length;

      const finalVerdict: AnalysisResponse['verdict'] =
        badCalls > goodCalls ? 'INVALID_CALL' : 'VALID_CALL';

      const rawOutput = frameResults
        .map(
          (r) =>
            `Frame ${r.frameNumber}: ${r.verdict.toUpperCase()}\n${r.explanation}`
        )
        .join('\n\n');

      setResult({
        verdict: finalVerdict,
        raw_output: rawOutput,
        called_as: refCall,
        confidence: Math.round((Math.max(goodCalls, badCalls) / frameResults.length) * 100),
        details: `Analyzed ${frameResults.length} frames. Good calls: ${goodCalls}. Bad calls: ${badCalls}.`,
        frame_results: frameResults,
      });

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
