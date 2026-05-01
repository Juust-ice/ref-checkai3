'use client';

import { useEffect, useState } from 'react';
import { AnalysisResponse } from '@/app/page';

interface Props {
  result: AnalysisResponse;
  fileName: string;
  onReset: () => void;
}

const VERDICT_CONFIG = {
  VALID_CALL: {
    label: 'Valid Call',
    sublabel: 'Umpire correct',
    color: 'valid',
    icon: '✓',
    desc: 'The umpire\'s call aligns with the strike zone analysis.',
  },
  INVALID_CALL: {
    label: 'Invalid Call',
    sublabel: 'Umpire incorrect',
    color: 'invalid',
    icon: '✗',
    desc: 'The umpire\'s call does not match the strike zone analysis.',
  },
  INCONCLUSIVE: {
    label: 'Inconclusive',
    sublabel: 'Insufficient data',
    color: 'inconclusive',
    icon: '?',
    desc: 'Video quality or angle prevented a confident determination.',
  },
};

export default function AnalysisResult({ result, fileName, onReset }: Props) {
  const [revealed, setRevealed] = useState(false);
  const cfg = VERDICT_CONFIG[result.verdict];

  useEffect(() => {
    const t = setTimeout(() => setRevealed(true), 80);
    return () => clearTimeout(t);
  }, []);

  return (
    <div className={`result-page ${revealed ? 'result-page--in' : ''}`}>

      {/* Verdict banner */}
      <div className={`verdict-banner verdict-banner--${cfg.color}`}>
        <div className="verdict-icon-ring">
          <span className="verdict-icon">{cfg.icon}</span>
        </div>
        <div className="verdict-text-group">
          <div className="verdict-sublabel">{cfg.sublabel}</div>
          <h1 className="verdict-label">{cfg.label}</h1>
        </div>
        {result.confidence !== undefined && (
          <div className="verdict-confidence">
            <div className="conf-num">{result.confidence}%</div>
            <div className="conf-word">confidence</div>
            <div className="conf-bar-track">
              <div
                className={`conf-bar-fill conf-bar-fill--${cfg.color}`}
                style={{ width: `${result.confidence}%` }}
              />
            </div>
          </div>
        )}
      </div>

      {/* Raw pipeline output — the main string from your backend */}
      <div className="raw-output-block">
        <div className="raw-output-header">
          <span className="raw-output-tag">Pipeline output</span>
          <span className="raw-output-file">{fileName}</span>
        </div>
        <pre className="raw-output-text">{result.raw_output}</pre>
      </div>

      {/* Structured metadata — renders if your pipeline returns it */}
      {(result.pitch_frame || result.count_before || result.called_as !== undefined || result.ball_in_zone !== undefined) && (
        <div className="meta-grid">
          {result.pitch_frame !== undefined && (
            <MetaCard label="Pitch frame" value={`#${result.pitch_frame}`} sub="YOLO detection" />
          )}
          {result.count_before && result.count_after && (
            <MetaCard
              label="Count change"
              value={`${result.count_before} → ${result.count_after}`}
              sub="Count detection"
            />
          )}
          {result.called_as && (
            <MetaCard
              label="Umpire called"
              value={result.called_as.toUpperCase()}
              sub="From count delta"
              highlight={result.verdict === 'INVALID_CALL' ? 'bad' : 'good'}
            />
          )}
          {result.ball_in_zone !== undefined && (
            <MetaCard
              label="Ball in zone"
              value={result.ball_in_zone ? 'YES' : 'NO'}
              sub="OpenCV analysis"
              highlight={result.ball_in_zone ? 'good' : 'bad'}
            />
          )}
        </div>
      )}

      {/* Extra details */}
      {result.details && (
        <div className="details-block">
          <div className="details-label">Technical details</div>
          <p className="details-text">{result.details}</p>
        </div>
      )}

      <button className="btn-primary btn-reset" onClick={onReset}>
        ← Analyze another pitch
      </button>
    </div>
  );
}

function MetaCard({ label, value, sub, highlight }: {
  label: string;
  value: string;
  sub: string;
  highlight?: 'good' | 'bad';
}) {
  return (
    <div className="meta-card">
      <div className="meta-label">{label}</div>
      <div className={`meta-value ${highlight ? `meta-value--${highlight}` : ''}`}>{value}</div>
      <div className="meta-sub">{sub}</div>
    </div>
  );
}
