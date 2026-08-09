/**
 * In-memory Payment Session Store
 * Razorpay-style ephemeral sessions — no DB persistence needed for mock.
 * Sessions expire after 30 minutes.
 */

import { CatalogService } from './services/catalog.service';

export type PaymentMethod = 'CARD' | 'UPI' | 'NET_BANKING' | 'EMI';
export type SessionStatus = 'PENDING' | 'COMPLETED' | 'EXPIRED';

export interface PaymentSession {
  session_id: string;
  order_id: string;
  inventory_id: number;
  user_id: string;
  amount_usd: number;
  currency: 'USD';
  type: 'PURCHASE' | 'RENTAL';
  status: SessionStatus;
  created_at: string;
  expires_at: string;
  customer_name?: string;
  customer_email?: string;
  rental_details?: {
    start_date: string;
    end_date: string;
    total_days: number;
    daily_rate_usd: number;
    rental_fee_usd: number;
    security_deposit_usd: number;
    insurance_addon_usd: number;
    service_fee_usd: number;
  };
  vehicle: {
    brand: string;
    model: string;
    trim_name: string;
    model_year: number;
    vin?: string;
    image_url?: string;
    body_style?: string;
    fuel_type?: string;
    power_hp?: number;
    is_rentable?: number;
    rental_daily_rate_usd?: number;
    security_deposit_usd?: number;
  };
  // Set on COMPLETED
  transaction_id?: string;
  certificate_id?: string;
}

// Singleton store
const sessions = new Map<string, PaymentSession>();

function randomHex(len: number): string {
  const chars = '0123456789abcdef';
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * 16)]).join('');
}

function randomUpperAlnum(len: number): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  return Array.from({ length: len }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
}

export const PaymentSessionStore = {
  create(params: {
    inventory_id: number;
    user_id: string;
    type?: 'PURCHASE' | 'RENTAL';
    startDate?: string;
    endDate?: string;
    includeInsurance?: boolean;
    customer_name?: string;
    customer_email?: string;
  }): PaymentSession | { error: string } {
    const {
      inventory_id,
      user_id,
      type = 'PURCHASE',
      startDate,
      endDate,
      includeInsurance = false,
      customer_name,
      customer_email,
    } = params;

    // getCarById handles both trim_id and inventory_id
    const car = CatalogService.getCarById(inventory_id);
    if (!car) {
      return { error: `Inventory unit #${inventory_id} not found or unavailable.` };
    }

    const session_id = `pay_sess_${randomHex(8)}`;
    const order_id = `ORDER-${randomUpperAlnum(8)}`;
    const now = new Date();
    const expires = new Date(now.getTime() + 30 * 60 * 1000);

    let amount_usd = 0;
    let rental_details: PaymentSession['rental_details'] = undefined;

    if (type === 'RENTAL') {
      const todayStr = new Date().toISOString().split('T')[0];
      const startStr = startDate || todayStr;
      const defaultEnd = new Date(new Date(startStr).getTime() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const endStr = endDate || defaultEnd;

      const start = new Date(startStr);
      const end = new Date(endStr);
      const diffTime = Math.abs(end.getTime() - start.getTime());
      const total_days = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

      const daily_rate_usd = car.rental_daily_rate_usd || 85;
      const security_deposit_usd = car.security_deposit_usd || 500;
      const rental_fee_usd = total_days * daily_rate_usd;
      const insurance_addon_usd = includeInsurance ? total_days * 15 : 0;
      const service_fee_usd = 15;

      amount_usd = rental_fee_usd + security_deposit_usd + insurance_addon_usd + service_fee_usd;

      rental_details = {
        start_date: startStr,
        end_date: endStr,
        total_days,
        daily_rate_usd,
        rental_fee_usd,
        security_deposit_usd,
        insurance_addon_usd,
        service_fee_usd,
      };
    } else {
      // Purchase Breakdown: base + 1.5% processing + $299 delivery + $149 doc fee
      const base = car.listing_price_usd || car.price_usd || 0;
      const processingFee = Math.round(base * 0.015);
      amount_usd = base + processingFee + 299 + 149;
    }

    const session: PaymentSession = {
      session_id,
      order_id,
      inventory_id,
      user_id,
      amount_usd,
      currency: 'USD',
      type,
      status: 'PENDING',
      created_at: now.toISOString(),
      expires_at: expires.toISOString(),
      customer_name,
      customer_email,
      rental_details,
      vehicle: {
        brand: car.brand,
        model: car.model,
        trim_name: car.trim_name,
        model_year: car.model_year,
        vin: car.vin,
        image_url: car.primary_image_url,
        body_style: car.body_style,
        fuel_type: car.fuel_type,
        power_hp: car.power_hp,
        is_rentable: car.is_rentable,
        rental_daily_rate_usd: car.rental_daily_rate_usd,
        security_deposit_usd: car.security_deposit_usd,
      },
    };

    sessions.set(session_id, session);
    return session;
  },

  get(session_id: string): PaymentSession | null {
    const session = sessions.get(session_id);
    if (!session) return null;

    // Auto-expire check
    if (session.status === 'PENDING' && new Date() > new Date(session.expires_at)) {
      session.status = 'EXPIRED';
      sessions.set(session_id, session);
    }

    return session;
  },

  complete(
    session_id: string,
    transaction_id: string,
    certificate_id: string
  ): boolean {
    const session = sessions.get(session_id);
    if (!session) return false;
    session.status = 'COMPLETED';
    session.transaction_id = transaction_id;
    session.certificate_id = certificate_id;
    sessions.set(session_id, session);
    return true;
  },

  generateTransactionId(): string {
    return `TXN-${randomUpperAlnum(8)}`;
  },
};
