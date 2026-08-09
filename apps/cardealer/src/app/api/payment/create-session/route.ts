import { NextRequest, NextResponse } from 'next/server';
import { PaymentSessionStore } from '@/lib/payment-sessions';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      inventoryId,
      userId: requestedUserId,
      type = 'PURCHASE',
      startDate,
      endDate,
      includeInsurance,
      customerName,
      customerEmail,
    } = body;

    if (!inventoryId) {
      return NextResponse.json({ error: 'inventoryId is required' }, { status: 400 });
    }

    // Resolve userId from body or session cookie
    let userId = requestedUserId;
    if (!userId) {
      const cookieStore = await cookies();
      const sessionUser = cookieStore.get('cardealer_user')?.value;
      if (sessionUser) {
        try {
          const u = JSON.parse(sessionUser);
          userId = u.id;
        } catch (_) {}
      }
    }
    if (!userId) userId = 'usr_guest_buyer';

    const result = PaymentSessionStore.create({
      inventory_id: Number(inventoryId),
      user_id: userId,
      type: type.toUpperCase() === 'RENTAL' ? 'RENTAL' : 'PURCHASE',
      startDate,
      endDate,
      includeInsurance,
      customer_name: customerName,
      customer_email: customerEmail,
    });

    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: 404 });
    }

    const baseUrl = req.headers.get('x-forwarded-proto')
      ? `${req.headers.get('x-forwarded-proto')}://${req.headers.get('host')}`
      : 'http://localhost:3000';

    return NextResponse.json({
      session_id: result.session_id,
      order_id: result.order_id,
      checkout_url: `${baseUrl}/checkout?session=${result.session_id}`,
      amount_usd: result.amount_usd,
      currency: result.currency,
      type: result.type,
      expires_at: result.expires_at,
      rental_details: result.rental_details,
      vehicle: result.vehicle,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
