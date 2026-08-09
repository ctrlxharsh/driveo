import { NextRequest, NextResponse } from 'next/server';
import { PurchaseService } from '@/lib/services/purchase.service';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { inventoryId, userId: requestedUserId, paymentMethod } = body;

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

    if (!userId) {
      userId = 'usr_buyer_sarah_chen';
    }

    if (!inventoryId) {
      return NextResponse.json({ error: 'Inventory ID is required' }, { status: 400 });
    }

    const result = PurchaseService.buyVehicle(userId, Number(inventoryId), paymentMethod);
    if (!result.success) {
      return NextResponse.json({ error: result.message }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
