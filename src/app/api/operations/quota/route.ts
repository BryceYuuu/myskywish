import { NextRequest, NextResponse } from 'next/server';
import { operationsActor, operationsError, operationsHeaders } from '@/lib/server/operations';
import { getQuotaState } from '@/lib/server/quota-state';
import { quotaView } from '@/app/admin/quota-view';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const actor = await operationsActor(request);
    if (actor.mode !== 'live') return new NextResponse(null, { status: 204, headers: operationsHeaders });
    return NextResponse.json(quotaView(getQuotaState()), { headers: operationsHeaders });
  } catch (error) {
    const { message, status } = operationsError(error);
    return NextResponse.json({ error: message }, { status, headers: operationsHeaders });
  }
}
