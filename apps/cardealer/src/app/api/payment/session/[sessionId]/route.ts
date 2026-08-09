import { NextRequest, NextResponse } from 'next/server';
import { PaymentSessionStore } from '@/lib/payment-sessions';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;
    const session = PaymentSessionStore.get(sessionId);

    if (!session) {
      return NextResponse.json({ error: 'Session not found.' }, { status: 404 });
    }

    const baseUrl = req.headers.get('x-forwarded-proto')
      ? `${req.headers.get('x-forwarded-proto')}://${req.headers.get('host')}`
      : 'http://localhost:3000';

    return NextResponse.json({
      session_id: session.session_id,
      order_id: session.order_id,
      status: session.status,
      amount_usd: session.amount_usd,
      currency: session.currency,
      created_at: session.created_at,
      expires_at: session.expires_at,
      customer_name: session.customer_name,
      customer_email: session.customer_email,
      vehicle: session.vehicle,
      checkout_url: `${baseUrl}/checkout?session=${session.session_id}`,
      transaction_id: session.transaction_id,
      certificate_id: session.certificate_id,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
