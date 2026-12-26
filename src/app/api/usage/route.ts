import { NextRequest, NextResponse } from 'next/server';
import { readJSON } from '@/lib/server/request-input';
import { AppError } from '@/lib/server/common';
import { operationsActor, operationsError, operationsHeaders } from '@/lib/server/operations';
import { readUsage, recordUsage, usageBatch, usageBudget } from '@/lib/server/usage';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/** Pages report anonymous counts here. The request carries no cookie and the response sets none. */
export async function POST(req: NextRequest) {
  try {
    const body = await readJSON(req, 4_000);
    const events = usageBatch(body?.events, req);
    if (usageBudget()) await recordUsage(events);
    return new NextResponse(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    const known = error instanceof AppError;
    return NextResponse.json({ error: known ? error.message : '请求格式不正确' }, { status: known ? error.status : 400, headers: { 'Cache-Control': 'no-store' } });
  }
}

/** Administrators read the daily counts. */
export async function GET(req: NextRequest) {
  try {
    const actor = await operationsActor(req);
    return NextResponse.json(await readUsage(actor.mode === 'live' ? { actor: actor.id } : null, Number(req.nextUrl.searchParams.get('days') ?? 14)), { headers: operationsHeaders });
  } catch (error) {
    const { status, message } = operationsError(error);
    return NextResponse.json({ error: message }, { status, headers: operationsHeaders });
  }
}
