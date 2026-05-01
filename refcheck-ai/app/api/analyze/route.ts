import { NextRequest, NextResponse } from 'next/server';

// ─────────────────────────────────────────────────────────────
//  RefCheck AI — Backend Bridge
//
//  Forwards the uploaded video directly to the Cloud Run pipeline
//  as multipart/form-data with field name "video".
//
//  Backend endpoint:
//    POST https://refchekc-ai-backendpt1-90117210929.us-south1.run.app/analyze-frame
//
//  Expected response shape from the backend:
//  {
//    "verdict": "VALID_CALL" | "INVALID_CALL" | "INCONCLUSIVE",
//    "raw_output": "<validation string from your pipeline>",
//    "pitch_frame": 142,          // optional
//    "count_before": "1-1",       // optional
//    "count_after":  "1-2",       // optional
//    "called_as":   "strike",     // optional — "strike" | "ball"
//    "ball_in_zone": false,       // optional
//    "confidence":   91,          // optional — 0-100
//    "details":      "..."        // optional
//  }
// ─────────────────────────────────────────────────────────────

export const runtime = 'nodejs';
export const maxDuration = 120; // seconds — Cloud Run may take a while on large clips

const BACKEND_URL =
  'https://refchekc-ai-backendpt1-90117210929.us-south1.run.app/analyze-frame';

export async function POST(req: NextRequest) {
  try {
    // ── 1. Parse incoming form data ───────────────────────────
    const incoming = await req.formData();
    const file = incoming.get('video');

    if (!file || typeof file === 'string') {
      return NextResponse.json({ error: 'No video file provided' }, { status: 400 });
    }

    const videoFile = file as File;
    console.log(`[analyze] Forwarding "${videoFile.name}" (${(videoFile.size / 1024 / 1024).toFixed(1)} MB) → ${BACKEND_URL}`);

    // ── 2. Forward raw file to Cloud Run backend ──────────────
    // We stream the file bytes directly — no disk write needed.
    const fwd = new FormData();
    fwd.append('video', videoFile, videoFile.name);

    const backendRes = await fetch(BACKEND_URL, {
      method: 'POST',
      body: fwd,
      // No Content-Type header — fetch sets it automatically with boundary
    });

    // ── 3. Surface backend errors clearly ─────────────────────
    if (!backendRes.ok) {
      const errText = await backendRes.text().catch(() => '(no body)');
      console.error(`[analyze] Backend returned ${backendRes.status}:`, errText);
      return NextResponse.json(
        { error: `Backend error ${backendRes.status}: ${errText}` },
        { status: 502 }
      );
    }

    // ── 4. Parse and return JSON from backend ─────────────────
    const data = await backendRes.json();
    console.log('[analyze] Backend response:', JSON.stringify(data).slice(0, 200));
    return NextResponse.json(data);

  } catch (err: unknown) {
    console.error('[analyze] Unexpected error:', err);
    const message = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
