import { getDb } from '../db';
import { CatalogService } from './catalog.service';
import { UserPurchase } from '@/types/car';

export const PurchaseService = {
  buyVehicle(
    userId: string,
    inventoryId: number,
    paymentMethod = '1-CLICK_INSTANT_CHECKOUT'
  ): { success: boolean; message: string; purchase?: UserPurchase } {
    const db = getDb();

    // 1. Fetch current vehicle inventory status
    const inv = db.prepare(`
      SELECT id, trim_id, status, listing_price_usd, vin, stock_number 
      FROM dealer_inventory 
      WHERE id = ?
    `).get(inventoryId) as { id: number; trim_id: number; status: string; listing_price_usd: number; vin: string; stock_number: string } | undefined;

    if (!inv) {
      return { success: false, message: 'Vehicle inventory listing not found.' };
    }

    if (inv.status !== 'AVAILABLE') {
      return { 
        success: false, 
        message: `This vehicle is currently ${inv.status.toLowerCase()} and cannot be purchased.` 
      };
    }

    // 2. Atomic transaction: Mark inventory as SOLD and create user_purchase record
    try {
      db.exec('BEGIN TRANSACTION');

      db.prepare(`
        UPDATE dealer_inventory 
        SET status = 'SOLD' 
        WHERE id = ?
      `).run(inventoryId);

      const purchaseRes = db.prepare(`
        INSERT INTO user_purchases (
          user_id, inventory_id, trim_id, purchase_price_usd, status, payment_method, notes
        )
        VALUES (?, ?, ?, ?, 'COMPLETED', ?, ?)
      `).run(
        userId,
        inventoryId,
        inv.trim_id,
        inv.listing_price_usd,
        paymentMethod,
        `Verified digital certificate issued for VIN ${inv.vin}`
      );

      db.exec('COMMIT');

      const purchaseId = Number(purchaseRes.lastInsertRowid);
      const car = CatalogService.getCarById(inv.trim_id);

      const purchase: UserPurchase = {
        id: purchaseId,
        user_id: userId,
        inventory_id: inventoryId,
        trim_id: inv.trim_id,
        purchase_price_usd: inv.listing_price_usd,
        purchase_date: new Date().toISOString(),
        status: 'COMPLETED',
        payment_method: paymentMethod,
        notes: `Verified digital certificate issued for VIN ${inv.vin}`,
        car: car!,
      };

      return {
        success: true,
        message: 'Vehicle purchased successfully! Added to your Personal Garage.',
        purchase,
      };
    } catch (err: any) {
      try {
        db.exec('ROLLBACK');
      } catch (_) {}
      return { success: false, message: err?.message || 'Transaction failed.' };
    }
  },

  getUserGarage(userId: string): UserPurchase[] {
    const db = getDb();
    const rows = db.prepare(`
      SELECT 
        up.id, up.user_id, up.inventory_id, up.trim_id, up.purchase_price_usd,
        up.purchase_date, up.status, up.payment_method, up.notes,
        inv.vin, inv.stock_number, inv.mileage, inv.exterior_color, inv.interior_color, inv.dealer_location,
        t.trim_name, t.model_year, t.body_style, t.seating_capacity, t.primary_image_url,
        b.name AS brand, b.logo_url AS brand_logo_url,
        m.name AS model,
        pw.fuel_type, pw.power_hp, pw.drivetrain, pw.transmission_type, pw.zero_to_sixty_mph,
        fe.mpg_combined
      FROM user_purchases up
      JOIN dealer_inventory inv ON up.inventory_id = inv.id
      JOIN car_trims t ON up.trim_id = t.id
      JOIN brands b ON t.brand_id = b.id
      JOIN models m ON t.model_id = m.id
      JOIN powertrains pw ON t.id = pw.trim_id
      LEFT JOIN fuel_efficiency fe ON t.id = fe.trim_id
      WHERE up.user_id = ?
      ORDER BY up.id DESC
    `).all(userId) as any[];

    return rows.map((r) => ({
      id: r.id,
      user_id: r.user_id,
      inventory_id: r.inventory_id,
      trim_id: r.trim_id,
      purchase_price_usd: r.purchase_price_usd,
      purchase_date: r.purchase_date,
      status: r.status,
      payment_method: r.payment_method,
      notes: r.notes,
      car: {
        id: r.trim_id,
        trim_id: r.trim_id,
        model_id: 0,
        brand_id: 0,
        brand: r.brand,
        brand_logo_url: r.brand_logo_url,
        model: r.model,
        trim_name: r.trim_name,
        model_year: r.model_year,
        market_region: 'US',
        body_style: r.body_style,
        doors: 4,
        seating_capacity: r.seating_capacity,
        primary_image_url: r.primary_image_url,
        fuel_type: r.fuel_type,
        power_hp: r.power_hp,
        drivetrain: r.drivetrain,
        transmission_type: r.transmission_type,
        zero_to_sixty_mph: r.zero_to_sixty_mph,
        price_usd: r.purchase_price_usd,
        inventory_id: r.inventory_id,
        vin: r.vin,
        stock_number: r.stock_number,
        condition: 'NEW',
        mileage: r.mileage,
        listing_price_usd: r.purchase_price_usd,
        exterior_color: r.exterior_color,
        interior_color: r.interior_color,
        status: 'SOLD',
        dealer_location: r.dealer_location,
        mpg_combined: r.mpg_combined,
      },
    }));
  },
};
