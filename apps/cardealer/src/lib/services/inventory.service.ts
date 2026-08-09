import { getDb } from '../db';
import { CarTrim, DealerMetrics } from '@/types/car';

export const InventoryService = {
  getDealerInventory(search?: string, status = 'ALL', page = 1, limit = 20) {
    const db = getDb();
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        inv.id AS inventory_id, inv.vin, inv.stock_number, inv.condition, inv.mileage,
        inv.listing_price_usd, inv.exterior_color, inv.interior_color, inv.status, inv.dealer_location,
        inv.created_at,
        t.id, t.id AS trim_id, t.model_id, t.brand_id, t.trim_name, t.model_year,
        t.body_style, t.seating_capacity, t.primary_image_url,
        b.name AS brand, b.logo_url AS brand_logo_url,
        m.name AS model,
        pw.fuel_type, pw.power_hp, pw.drivetrain,
        p.price_usd
      FROM dealer_inventory inv
      JOIN car_trims t ON inv.trim_id = t.id
      JOIN brands b ON t.brand_id = b.id
      JOIN models m ON t.model_id = m.id
      LEFT JOIN powertrains pw ON t.id = pw.trim_id
      LEFT JOIN pricing p ON t.id = p.trim_id
      WHERE 1=1
    `;

    const conditions: string[] = [];
    const params: any[] = [];

    if (status && status !== 'ALL') {
      conditions.push('inv.status = ?');
      params.push(status);
    }

    if (search && search.trim()) {
      const s = `%${search.trim()}%`;
      conditions.push('(b.name LIKE ? OR m.name LIKE ? OR t.trim_name LIKE ? OR inv.vin LIKE ? OR inv.stock_number LIKE ?)');
      params.push(s, s, s, s, s);
    }

    if (conditions.length > 0) {
      query += ' AND ' + conditions.join(' AND ');
    }

    query += ' ORDER BY inv.id DESC LIMIT ? OFFSET ?';

    const countQuery = `
      SELECT COUNT(*) as total 
      FROM dealer_inventory inv
      JOIN car_trims t ON inv.trim_id = t.id
      JOIN brands b ON t.brand_id = b.id
      JOIN models m ON t.model_id = m.id
      WHERE 1=1 ${conditions.length > 0 ? ' AND ' + conditions.join(' AND ') : ''}
    `;

    const totalRow = db.prepare(countQuery).get(...params) as unknown as { total: number };
    const items = db.prepare(query).all(...params, limit, offset) as unknown as CarTrim[];

    return {
      items,
      total: totalRow ? totalRow.total : 0,
      page,
      limit,
    };
  },

  getDealerMetrics(): DealerMetrics {
    const db = getDb();

    const countsRow = db.prepare(`
      SELECT 
        COUNT(*) as total,
        SUM(CASE WHEN status = 'AVAILABLE' THEN 1 ELSE 0 END) as available,
        SUM(CASE WHEN status = 'SOLD' THEN 1 ELSE 0 END) as sold,
        SUM(CASE WHEN status = 'AVAILABLE' THEN listing_price_usd ELSE 0 END) as fleet_value
      FROM dealer_inventory
    `).get() as unknown as { total: number; available: number; sold: number; fleet_value: number };

    const revenueRow = db.prepare(`
      SELECT SUM(purchase_price_usd) as revenue FROM user_purchases
    `).get() as unknown as { revenue: number | null };

    const brandBreakdown = db.prepare(`
      SELECT 
        b.name as brand,
        COUNT(inv.id) as count,
        SUM(inv.listing_price_usd) as value
      FROM dealer_inventory inv
      JOIN car_trims t ON inv.trim_id = t.id
      JOIN brands b ON t.brand_id = b.id
      WHERE inv.status = 'AVAILABLE'
      GROUP BY b.id
      ORDER BY count DESC
    `).all() as unknown as { brand: string; count: number; value: number }[];

    const recentSalesQuery = `
      SELECT 
        up.id, up.user_id, up.inventory_id, up.trim_id, up.purchase_price_usd,
        up.purchase_date, up.status, up.payment_method,
        inv.vin, inv.stock_number, inv.exterior_color,
        t.trim_name, t.model_year, t.primary_image_url,
        b.name AS brand, m.name AS model
      FROM user_purchases up
      JOIN dealer_inventory inv ON up.inventory_id = inv.id
      JOIN car_trims t ON up.trim_id = t.id
      JOIN brands b ON t.brand_id = b.id
      JOIN models m ON t.model_id = m.id
      ORDER BY up.id DESC
      LIMIT 10
    `;
    const recentSales = db.prepare(recentSalesQuery).all() as unknown as any[];

    return {
      totalInventoryCount: countsRow?.total || 0,
      availableCount: countsRow?.available || 0,
      soldCount: countsRow?.sold || 0,
      totalFleetValueUsd: countsRow?.fleet_value || 0,
      totalRevenueUsd: revenueRow?.revenue || 0,
      brandBreakdown,
      recentSales,
    };
  },

  updateInventoryItem(
    inventoryId: number,
    data: {
      listing_price_usd?: number;
      is_rentable?: number;
      rental_daily_rate_usd?: number;
      security_deposit_usd?: number;
      mileage?: number;
      status?: 'AVAILABLE' | 'RESERVED' | 'SOLD';
      exterior_color?: string;
      interior_color?: string;
      dealer_location?: string;
    }
  ) {
    const db = getDb();
    const fields: string[] = [];
    const params: any[] = [];

    if (data.listing_price_usd !== undefined) {
      fields.push('listing_price_usd = ?');
      params.push(data.listing_price_usd);
    }
    if (data.is_rentable !== undefined) {
      fields.push('is_rentable = ?');
      params.push(data.is_rentable);
    }
    if (data.rental_daily_rate_usd !== undefined) {
      fields.push('rental_daily_rate_usd = ?');
      params.push(data.rental_daily_rate_usd);
    }
    if (data.security_deposit_usd !== undefined) {
      fields.push('security_deposit_usd = ?');
      params.push(data.security_deposit_usd);
    }
    if (data.mileage !== undefined) {
      fields.push('mileage = ?');
      params.push(data.mileage);
    }
    if (data.status !== undefined) {
      fields.push('status = ?');
      params.push(data.status);
    }
    if (data.exterior_color !== undefined) {
      fields.push('exterior_color = ?');
      params.push(data.exterior_color);
    }
    if (data.interior_color !== undefined) {
      fields.push('interior_color = ?');
      params.push(data.interior_color);
    }
    if (data.dealer_location !== undefined) {
      fields.push('dealer_location = ?');
      params.push(data.dealer_location);
    }

    if (fields.length === 0) return false;

    params.push(inventoryId);
    const sql = `UPDATE dealer_inventory SET ${fields.join(', ')} WHERE id = ?`;
    db.prepare(sql).run(...params);

    if (data.status === 'AVAILABLE') {
      db.prepare('DELETE FROM user_purchases WHERE inventory_id = ?').run(inventoryId);
      db.prepare('DELETE FROM car_rentals WHERE inventory_id = ?').run(inventoryId);
    }

    return true;
  },

  deleteInventoryItem(inventoryId: number) {
    const db = getDb();
    db.prepare('DELETE FROM user_purchases WHERE inventory_id = ?').run(inventoryId);
    db.prepare('DELETE FROM car_rentals WHERE inventory_id = ?').run(inventoryId);
    db.prepare('DELETE FROM dealer_inventory WHERE id = ?').run(inventoryId);
    return true;
  },

  addNewVehicle(data: {
    brand_id: number;
    model_name: string;
    trim_name: string;
    model_year: number;
    body_style: string;
    fuel_type: string;
    power_hp: number;
    drivetrain: string;
    price_usd: number;
    condition: 'NEW' | 'CERTIFIED_PRE_OWNED' | 'USED';
    mileage: number;
    exterior_color: string;
    interior_color: string;
    primary_image_url: string;
    dealer_location?: string;
    summary_description?: string;
  }) {
    const db = getDb();

    let model = db.prepare('SELECT id FROM models WHERE brand_id = ? AND LOWER(name) = LOWER(?)').get(
      data.brand_id,
      data.model_name
    ) as unknown as { id: number } | undefined;

    let modelId = model?.id;
    if (!modelId) {
      const slug = data.model_name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const res = db.prepare(`
        INSERT INTO models (brand_id, name, slug, vehicle_class)
        VALUES (?, ?, ?, ?)
      `).run(data.brand_id, data.model_name, slug, data.body_style);
      modelId = Number(res.lastInsertRowid);
    }

    const trimRes = db.prepare(`
      INSERT INTO car_trims (
        model_id, brand_id, trim_name, model_year, market_region, body_style, 
        doors, seating_capacity, primary_image_url, is_active_production
      )
      VALUES (?, ?, ?, ?, 'US', ?, 4, 5, ?, 1)
    `).run(
      modelId,
      data.brand_id,
      data.trim_name,
      data.model_year,
      data.body_style,
      data.primary_image_url || 'https://images.unsplash.com/photo-1503376780353-7e6692767b70?w=800&auto=format&fit=crop&q=80'
    );
    const trimId = Number(trimRes.lastInsertRowid);

    db.prepare(`
      INSERT INTO powertrains (
        trim_id, fuel_type, power_hp, drivetrain, transmission_type
      )
      VALUES (?, ?, ?, ?, 'Automatic')
    `).run(trimId, data.fuel_type, data.power_hp, data.drivetrain);

    db.prepare(`
      INSERT INTO pricing (
        trim_id, price_usd, original_price, original_currency, is_price_fixed, price_type
      )
      VALUES (?, ?, ?, 'USD', 1, 'MSRP')
    `).run(trimId, data.price_usd, data.price_usd);

    db.prepare(`
      INSERT INTO ai_recommendation_meta (
        trim_id, lifestyle_tags, practicality_score, performance_score, fuel_economy_score, luxury_score, summary_description
      )
      VALUES (?, 'Luxury Executive, Performance & Sport', 8, 8, 7, 9, ?)
    `).run(trimId, data.summary_description || `${data.model_year} ${data.model_name} ${data.trim_name}`);

    const randomVinSuffix = Math.floor(1000000 + Math.random() * 9000000);
    const stockNumber = `STK-${data.model_year}-${Math.floor(10000 + Math.random() * 90000)}`;
    const invRes = db.prepare(`
      INSERT INTO dealer_inventory (
        trim_id, vin, stock_number, condition, mileage, listing_price_usd,
        exterior_color, interior_color, status, dealer_location
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'AVAILABLE', ?)
    `).run(
      trimId,
      `1CD${data.brand_id}US${data.model_year}${randomVinSuffix}`,
      stockNumber,
      data.condition,
      data.mileage,
      data.price_usd,
      data.exterior_color,
      data.interior_color,
      data.dealer_location || 'Main Showroom - Flagship Lot'
    );

    return {
      inventory_id: Number(invRes.lastInsertRowid),
      trim_id: trimId,
      stock_number: stockNumber,
    };
  },
};
