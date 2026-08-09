import { getDb } from '../db';
import { CarRental } from '@/types/car';
import { CatalogService } from './catalog.service';

export function generateRentalCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `RENT-${code}`;
}

export const RentalService = {
  checkAvailability(inventoryId: number, startDate: string, endDate: string): boolean {
    const db = getDb();
    const query = `
      SELECT COUNT(*) as count FROM car_rentals
      WHERE inventory_id = ?
        AND status = 'ACTIVE'
        AND NOT (end_date < ? OR start_date > ?)
    `;
    const row = db.prepare(query).get(inventoryId, startDate, endDate) as { count: number };
    return row ? row.count === 0 : true;
  },

  createRental(params: {
    userId: string;
    inventoryId: number;
    startDate: string;
    endDate: string;
    dailyRateUsd: number;
    securityDepositUsd: number;
    insuranceAddonUsd?: number;
    paymentMethod?: string;
    transactionId?: string;
  }): { rental?: CarRental; error?: string } {
    const {
      userId,
      inventoryId,
      startDate,
      endDate,
      dailyRateUsd,
      securityDepositUsd,
      insuranceAddonUsd = 0,
      paymentMethod = 'CARD',
      transactionId,
    } = params;

    const car = CatalogService.getCarById(inventoryId);
    if (!car) {
      return { error: `Inventory item #${inventoryId} not found.` };
    }

    if (!this.checkAvailability(inventoryId, startDate, endDate)) {
      return { error: `Vehicle is already reserved for the selected date range (${startDate} to ${endDate}).` };
    }

    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = Math.abs(end.getTime() - start.getTime());
    const totalDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

    const rentalTotalUsd = totalDays * dailyRateUsd;
    const totalPaidUsd = rentalTotalUsd + securityDepositUsd + insuranceAddonUsd;
    const rentalCode = generateRentalCode();

    const db = getDb();
    const stmt = db.prepare(`
      INSERT INTO car_rentals (
        rental_code, user_id, inventory_id, start_date, end_date,
        total_days, daily_rate_usd, rental_total_usd, security_deposit_usd,
        insurance_addon_usd, total_paid_usd, status, deposit_status,
        payment_method, transaction_id
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', 'HELD', ?, ?)
    `);

    const res = stmt.run(
      rentalCode,
      userId,
      inventoryId,
      startDate,
      endDate,
      totalDays,
      dailyRateUsd,
      rentalTotalUsd,
      securityDepositUsd,
      insuranceAddonUsd,
      totalPaidUsd,
      paymentMethod,
      transactionId || `TXN-${rentalCode}`
    );

    const rentalId = res.lastInsertRowid as number;
    const rental = this.getRentalById(rentalId);

    return { rental: rental || undefined };
  },

  getRentalById(id: number): CarRental | null {
    const db = getDb();
    const row = db.prepare(`SELECT * FROM car_rentals WHERE id = ?`).get(id) as any;
    if (!row) return null;

    const car = CatalogService.getCarById(row.inventory_id);
    if (!car) return null;

    return {
      ...row,
      car,
    };
  },

  getUserRentals(userId: string): CarRental[] {
    const db = getDb();
    const rows = db.prepare(`
      SELECT * FROM car_rentals
      WHERE user_id = ?
      ORDER BY created_at DESC
    `).all(userId) as any[];

    return rows
      .map((row) => {
        const car = CatalogService.getCarById(row.inventory_id);
        return car ? { ...row, car } : null;
      })
      .filter((r): r is CarRental => r !== null);
  },

  getAllRentals(): CarRental[] {
    const db = getDb();
    const rows = db.prepare(`
      SELECT * FROM car_rentals
      ORDER BY created_at DESC
    `).all() as any[];

    return rows
      .map((row) => {
        const car = CatalogService.getCarById(row.inventory_id);
        return car ? { ...row, car } : null;
      })
      .filter((r): r is CarRental => r !== null);
  },

  returnRental(rentalId: number): { success: boolean; message: string; depositRefundedUsd?: number } {
    const db = getDb();
    const rental = db.prepare(`SELECT * FROM car_rentals WHERE id = ?`).get(rentalId) as any;
    if (!rental) {
      return { success: false, message: `Rental record #${rentalId} not found.` };
    }

    if (rental.status === 'COMPLETED') {
      return { success: false, message: 'Rental is already completed.' };
    }

    db.prepare(`
      UPDATE car_rentals
      SET status = 'COMPLETED',
          deposit_status = 'REFUNDED'
      WHERE id = ?
    `).run(rentalId);

    return {
      success: true,
      message: `Rental ${rental.rental_code} successfully returned. Security deposit of $${rental.security_deposit_usd} has been refunded.`,
      depositRefundedUsd: rental.security_deposit_usd,
    };
  },
};
