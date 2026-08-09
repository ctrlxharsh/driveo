import { NextRequest, NextResponse } from 'next/server';
import { PaymentSessionStore, PaymentMethod } from '@/lib/payment-sessions';
import { PurchaseService } from '@/lib/services/purchase.service';
import { RentalService } from '@/lib/services/rental.service';

export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { session_id, payment_method } = body as {
      session_id: string;
      payment_method: PaymentMethod;
    };

    if (!session_id || !payment_method) {
      return NextResponse.json(
        { error: 'session_id and payment_method are required' },
        { status: 400 }
      );
    }

    const session = PaymentSessionStore.get(session_id);

    if (!session) {
      return NextResponse.json({ error: 'Payment session not found.' }, { status: 404 });
    }

    if (session.status === 'EXPIRED') {
      return NextResponse.json({ error: 'Payment session has expired.' }, { status: 410 });
    }

    if (session.status === 'COMPLETED') {
      return NextResponse.json({ error: 'Payment session already completed.' }, { status: 409 });
    }

    const transaction_id = PaymentSessionStore.generateTransactionId();

    if (session.type === 'RENTAL') {
      const details = session.rental_details;
      if (!details) {
        return NextResponse.json({ error: 'Invalid rental session details.' }, { status: 400 });
      }

      const rentalRes = RentalService.createRental({
        userId: session.user_id,
        inventoryId: session.inventory_id,
        startDate: details.start_date,
        endDate: details.end_date,
        dailyRateUsd: details.daily_rate_usd,
        securityDepositUsd: details.security_deposit_usd,
        insuranceAddonUsd: details.insurance_addon_usd,
        paymentMethod: `CHECKOUT_${payment_method}`,
        transactionId: transaction_id,
      });

      if (rentalRes.error || !rentalRes.rental) {
        return NextResponse.json({ error: rentalRes.error || 'Failed to create rental reservation.' }, { status: 400 });
      }

      const certificate_id = rentalRes.rental.rental_code;
      PaymentSessionStore.complete(session_id, transaction_id, certificate_id);

      return NextResponse.json({
        success: true,
        type: 'RENTAL',
        transaction_id,
        certificate_id,
        vin: rentalRes.rental.car.vin,
        session_id,
        rental: rentalRes.rental,
      });
    }

    // Execute atomic purchase via existing PurchaseService
    const purchaseResult = PurchaseService.buyVehicle(
      session.user_id,
      session.inventory_id,
      `CHECKOUT_${payment_method}`
    );

    if (!purchaseResult.success) {
      return NextResponse.json({ error: purchaseResult.message }, { status: 400 });
    }

    const certificate_id = `CERT-${purchaseResult.purchase?.id ?? Math.floor(Math.random() * 9000 + 1000)}`;

    PaymentSessionStore.complete(session_id, transaction_id, certificate_id);

    return NextResponse.json({
      success: true,
      type: 'PURCHASE',
      transaction_id,
      certificate_id,
      vin: purchaseResult.purchase?.car?.vin,
      session_id,
      purchase: purchaseResult.purchase,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
