'use client';

import { useEffect, useState } from 'react';

interface Props {
  fileName: string;
  onCancel: () => void;
}

const STEPS = [
  { id: 1, label: 'Uploading video', desc: 'Transferring to analysis server' },
  { id: 2, label: 'Running YOLO detection', desc: 'Finding pitch completion frame' },
  { id: 3, label: 'Detecting count change', desc: 'Identifying ball/strike call from clip' },
  { id: 4, label: 'OpenCV zone analysis', desc: 'Mapping ball position to strike zone' },
  { id: 5, label: 'Validating call', desc: 'Comparing umpire decision to zone data' },
];

export default function LoadingState({ fileName, onCancel }: Props) {
  const [activeStep, setActiveStep] = useState(1);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    const stepTimer = setInterval(() => {
      setActiveStep(s => Math.min(s + 1, STEPS.length));
    }, 4200);
    const elapsedTimer = setInterval(() => {
      setElapsed(e => e + 1);
    }, 1000);
    return () => { clearInterval(stepTimer); clearInterval(elapsedTimer); };
  }, []);

  return (
    <div className="loading-page">
      <div className="loading-header">
        <div className="loading-spinner">
          <div className="spinner-ring" />
          <span className="spinner-ball">⚾</span>
        </div>
        <h2 className="loading-title">Analyzing pitch</h2>
        <p className="loading-file">{fileName}</p>
      </div>

      <div className="loading-steps">
        {STEPS.map((step) => {
          const done = step.id < activeStep;
          const active = step.id === activeStep;
          const pending = step.id > activeStep;
          return (
            <div key={step.id} className={`lstep ${done ? 'lstep--done' : ''} ${active ? 'lstep--active' : ''} ${pending ? 'lstep--pending' : ''}`}>
              <div className="lstep-indicator">
                {done ? (
                  <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M2.5 7L5.5 10L11.5 4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
                  </svg>
                ) : active ? (
                  <div className="lstep-pulse" />
                ) : (
                  <div className="lstep-dot" />
                )}
              </div>
              <div className="lstep-content">
                <div className="lstep-label">{step.label}</div>
                <div className="lstep-desc">{step.desc}</div>
              </div>
              <div className="lstep-time">
                {done && <span className="lstep-check">✓</span>}
              </div>
            </div>
          );
        })}
      </div>

      <div className="loading-footer">
        <span className="loading-elapsed">{elapsed}s elapsed</span>
        <button className="btn-cancel" onClick={onCancel}>Cancel</button>
      </div>
    </div>
  );
}
