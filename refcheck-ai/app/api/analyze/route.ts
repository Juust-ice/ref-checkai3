import { NextRequest, NextResponse } from 'next/server';

export const runtime = 'nodejs';
export const maxDuration = 120;

const BACKEND_URL =
  'https://refchekc-ai-backendpt1-90117210929.us-south1.run.app/analyze-frame';

export async function POST(req: NextRequest) {
  try {
    const incoming = await req.formData();

    const image = incoming.get('image');
    const refCall = incoming.get('ref_call');

    if (!image || typeof image === 'string') {
      return NextResponse.json(
        { error: 'No image file provided. Expected field name: image' },
        { status: 400 }
      );
    }

    if (!refCall || typeof refCall !== 'string') {
      return NextResponse.json(
        { error: 'No ref_call provided. Expected "ball" or "strike".' },
        { status: 400 }
      );
    }

    const normalizedRefCall = refCall.trim().toLowerCase();

    if (normalizedRefCall !== 'ball' && normalizedRefCall !== 'strike') {
      return NextResponse.json(
        { error: 'ref_call must be only "ball" or "strike".' },
        { status: 400 }
      );
    }

    const imageFile = image as File;

    const fwd = new FormData();
    fwd.append('image', imageFile, imageFile.name || 'frame.jpg');
    fwd.append('ref_call', normalizedRefCall);

    const backendRes = await fetch(BACKEND_URL, {
      method: 'POST',
      body: fwd,
    });

    if (!backendRes.ok) {
      const errText = await backendRes.text().catch(() => '(no body)');
      return NextResponse.json(
        {
          error: `Backend error ${backendRes.status}`,
          details: errText,
        },
        { status: 502 }
      );
    }

    const data = await backendRes.json();

    return NextResponse.json({
      verdict: data.verdict,
      explanation: data.explanation,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unknown error';

    return NextResponse.json(
      { error: message },
      { status: 500 }
    );
  }
}
