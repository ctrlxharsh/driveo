import { NextRequest, NextResponse } from 'next/server';
import { RentalService } from '@/lib/services/rental.service';
import { cookies } from 'next/headers';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const dealerView = searchParams.get('dealerView') === 'true';
    let userId = searchParams.get('userId');

    if (dealerView) {
      const rentals = RentalService.getAllRentals();
      return NextResponse.json({ rentals });
    }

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

    if (!userId) userId = 'usr_buyer_sarah_chen';

    const rentals = RentalService.getUserRentals(userId);
    return NextResponse.json({ rentals, userId });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      inventoryId,
      userId: requestedUserId,
      startDate,
      endDate,
      dailyRateUsd,
      securityDepositUsd,
      insuranceAddonUsd,
      paymentMethod,
    } = body;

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
    if (!userId) userId = 'usr_buyer_sarah_chen';

    const result = RentalService.createRental({
      userId,
      inventoryId: Number(inventoryId),
      startDate,
      endDate,
      dailyRateUsd: Number(dailyRateUsd),
      securityDepositUsd: Number(securityDepositUsd || 500),
      insuranceAddonUsd: Number(insuranceAddonUsd || 0),
      paymentMethod,
    });

    if (result.error) {
      return NextResponse.json({ error: result.error }, { status: 400 });
    }

    return NextResponse.json({ success: true, rental: result.rental });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
