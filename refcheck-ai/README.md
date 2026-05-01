# RefCheck AI — Baseball Umpire Validation

GDG BorderHack 2026 · Sponsored Challenge

Validates baseball umpire calls via YOLO pitch detection + OCR count reading + OpenCV strike zone analysis.

## Quick Start

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

Without a backend configured, the app runs with stub responses to demo the UI.

## Backend Integration

Edit `app/api/analyze/route.ts`. Two modes:

**Option A — Python HTTP service (production)**
Set `PYTHON_BACKEND_URL=http://localhost:8000`. Route POSTs video_path + original_filename, expects JSON back.

**Option B — Shell out to script (dev)**
Set `PYTHON_SCRIPT_PATH=/path/to/analyze.py`. Route saves video to /tmp and calls `python3 script.py /tmp/file.mp4`, parses stdout as JSON.

## Expected JSON output from your pipeline

```json
{
  "verdict": "VALID_CALL | INVALID_CALL | INCONCLUSIVE",
  "raw_output": "UMPIRE CALL INVALIDATED: ...",
  "pitch_frame": 142,
  "count_before": "1-1",
  "count_after": "1-2",
  "called_as": "strike",
  "ball_in_zone": false,
  "confidence": 91,
  "details": "..."
}
```

`verdict` and `raw_output` are required. Everything else is optional metadata displayed in the UI.

## Deploy

```bash
npx vercel
```

Set env vars in Vercel dashboard. For Option B, deploy Python backend separately (Railway/Render/Cloud Run) and use Option A.

## License

MIT
