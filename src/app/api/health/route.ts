import type { NextRequest } from 'next/server';
import { mode } from '@/lib/server/config';
import { serviceClient } from '@/lib/server/live';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * Liveness check for an uptime monitor.
 * - `GET /api/health`: zero-DB liveness ping every 5–10 minutes to keep Render Free awake.
 * - `GET /api/health?keepalive=db`: lightweight 1-row read (e.g. once daily) to keep Supabase Free from auto-pausing after 7 idle days.
 */
export async function GET(req: NextRequest) {
  const headers = { 'Cache-Control': 'no-store' };
  const currentMode = mode();
  if (req.nextUrl.searchParams.get('keepalive') === 'db' && currentMode === 'live') {
    try {
      const { error } = await serviceClient().from('public_ideas').select('id').limit(1);
      if (error) {
        console.error('[health] db keepalive failed:', error.code || 'unknown', error.message);
        return Response.json({ ok: true, mode: currentMode, db: 'degraded' }, { status: 503, headers });
      }
      return Response.json({ ok: true, mode: currentMode, db: 'ok' }, { headers });
    } catch (err) {
      console.error('[health] db keepalive exception:', err instanceof Error ? err.message : 'unknown');
      return Response.json({ ok: true, mode: currentMode, db: 'degraded' }, { status: 503, headers });
    }
  }
  return Response.json({ ok: true, mode: currentMode }, { headers });
}
