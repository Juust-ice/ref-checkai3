'use client';

import { useRef, useState, useCallback } from 'react';

interface Props {
  onUpload: (file: File) => void;
}

const ACCEPTED = ['video/mp4', 'video/quicktime', 'video/x-msvideo', 'video/webm', 'video/mpeg'];
const MAX_MB = 500;

export default function UploadZone({ onUpload }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const [validationError, setValidationError] = useState('');

  const validate = (file: File): string | null => {
    if (!ACCEPTED.includes(file.type) && !file.name.match(/\.(mp4|mov|avi|webm|mpg|mpeg)$/i)) {
      return 'Please upload a video file (MP4, MOV, AVI, WebM)';
    }
    if (file.size > MAX_MB * 1024 * 1024) {
      return `File must be under ${MAX_MB}MB`;
    }
    return null;
  };

  const handleFile = useCallback((file: File) => {
    const err = validate(file);
    if (err) { setValidationError(err); return; }
    setValidationError('');
    onUpload(file);
  }, [onUpload]);

  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setDragging(true); };
  const onDragLeave = () => setDragging(false);
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };
  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) handleFile(file);
  };

  return (
    <div className="upload-page">
      <div className="upload-hero">
        <div className="upload-eyebrow">Step 1 of 1</div>
        <h1 className="upload-headline">Upload the pitch clip</h1>
        <p className="upload-sub">
          Drop any broadcast-angle video of a pitch. The system will locate the delivery frame,
          read the count change, and validate the call using OpenCV zone analysis.
        </p>
      </div>

      <div
        className={`drop-zone ${dragging ? 'drop-zone--active' : ''}`}
        onDragOver={onDragOver}
        onDragLeave={onDragLeave}
        onDrop={onDrop}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
        aria-label="Upload video file"
      >
        <input
          ref={inputRef}
          type="file"
          accept="video/*"
          className="file-input-hidden"
          onChange={onChange}
        />

        <div className="drop-zone-inner">
          <div className="drop-icon-ring">
            <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
              <path d="M16 4L16 22M16 4L10 10M16 4L22 10" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
              <path d="M4 26H28" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
            </svg>
          </div>
          <p className="drop-label">
            {dragging ? 'Release to upload' : 'Drop video here or click to browse'}
          </p>
          <p className="drop-hint">MP4 · MOV · AVI · WebM · up to {MAX_MB}MB</p>
        </div>

        <div className="drop-corner top-left" />
        <div className="drop-corner top-right" />
        <div className="drop-corner bottom-left" />
        <div className="drop-corner bottom-right" />
      </div>

      {validationError && (
        <div className="validation-error">{validationError}</div>
      )}

      <div className="pipeline-legend">
        <div className="pipeline-legend-title">What happens after upload</div>
        <div className="pipeline-steps">
          {[
            { icon: '🎯', label: 'YOLO detection', desc: 'Locates pitch completion frame' },
            { icon: '🔢', label: 'Count detection', desc: 'Identifies ball/strike call from clip' },
            { icon: '📐', label: 'OpenCV zone check', desc: 'Validates ball position in strike zone' },
            { icon: '⚖️', label: 'Call validation', desc: 'Compares umpire call against zone result' },
          ].map((s, i) => (
            <div key={i} className="pipeline-step">
              <span className="ps-icon">{s.icon}</span>
              <div>
                <div className="ps-label">{s.label}</div>
                <div className="ps-desc">{s.desc}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
