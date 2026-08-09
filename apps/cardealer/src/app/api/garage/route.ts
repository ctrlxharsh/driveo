import { NextRequest, NextResponse } from 'next/server';
import { PurchaseService } from '@/lib/services/purchase.service';
import { RentalService } from '@/lib/services/rental.service';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    let userId = searchParams.get('userId');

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

    const garage = PurchaseService.getUserGarage(userId);
    const rentals = RentalService.getUserRentals(userId);
    return NextResponse.json({ garage, rentals, userId });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
