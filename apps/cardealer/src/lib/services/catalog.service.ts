import { getDb } from '../db';
import { CarTrim, Brand, Model, FilterParams } from '@/types/car';

export const CatalogService = {
  getBrands(): Brand[] {
    const db = getDb();
    const rows = db.prepare(`
      SELECT 
        b.id, b.name, b.slug, b.country_of_origin, b.logo_url,
        COUNT(t.id) AS total_cars,
        SUM(CASE WHEN inv.status = 'AVAILABLE' THEN 1 ELSE 0 END) AS available_cars
      FROM brands b
      LEFT JOIN car_trims t ON b.id = t.brand_id
      LEFT JOIN dealer_inventory inv ON t.id = inv.trim_id
      GROUP BY b.id
      ORDER BY b.name ASC
    `).all() as unknown as Brand[];
    return rows;
  },

  getModels(brandId?: number): Model[] {
    const db = getDb();
    if (brandId) {
      return db.prepare(`
        SELECT m.*, b.name as brand_name 
        FROM models m
        JOIN brands b ON m.brand_id = b.id
        WHERE m.brand_id = ?
        ORDER BY m.name ASC
      `).all(brandId) as unknown as Model[];
    }
    return db.prepare(`
      SELECT m.*, b.name as brand_name 
      FROM models m
      JOIN brands b ON m.brand_id = b.id
      ORDER BY b.name ASC, m.name ASC
    `).all() as unknown as Model[];
  },

  getCars(params: FilterParams = {}): { cars: CarTrim[]; total: number; page: number; limit: number } {
    const db = getDb();
    const limit = params.limit || 12;
    const page = params.page || 1;
    const offset = (page - 1) * limit;

    let query = `
      SELECT 
        t.id, t.id AS trim_id, t.model_id, t.brand_id, t.trim_name, t.model_year,
        t.market_region, t.body_style, t.doors, t.seating_capacity, t.primary_image_url,
        b.name AS brand, b.country_of_origin AS brand_country, b.logo_url AS brand_logo_url,
        m.name AS model,
        pw.fuel_type, pw.power_hp, pw.torque_nm, pw.transmission_type, pw.drivetrain,
        pw.zero_to_sixty_mph, pw.top_speed_mph, pw.battery_capacity_kwh, pw.electric_range_miles,
        p.price_usd, p.original_price, p.original_currency, p.is_price_fixed,
        inv.id AS inventory_id, inv.vin, inv.stock_number, inv.condition, inv.mileage,
        inv.listing_price_usd, inv.is_rentable, inv.rental_daily_rate_usd, inv.security_deposit_usd,
        inv.exterior_color, inv.interior_color, inv.status, inv.dealer_location,
        fe.mpg_combined, fe.liters_per_100km,
        kf.has_sunroof_moonroof, kf.has_leather_seats, kf.has_360_camera, kf.has_apple_carplay, kf.safety_rating_stars,
        ai.lifestyle_tags, ai.practicality_score, ai.performance_score, ai.fuel_economy_score, ai.luxury_score, ai.summary_description
      FROM car_trims t
      JOIN brands b ON t.brand_id = b.id
      JOIN models m ON t.model_id = m.id
      JOIN powertrains pw ON t.id = pw.trim_id
      JOIN pricing p ON t.id = p.trim_id
      JOIN dealer_inventory inv ON t.id = inv.trim_id
      LEFT JOIN fuel_efficiency fe ON t.id = fe.trim_id
      LEFT JOIN key_features kf ON t.id = kf.trim_id
      LEFT JOIN ai_recommendation_meta ai ON t.id = ai.trim_id
      LEFT JOIN trim_categories tc ON t.id = tc.trim_id
      LEFT JOIN categories c ON tc.category_id = c.id
      WHERE 1=1
    `;

    const countQueryPrefix = `
      SELECT COUNT(DISTINCT t.id) as total
      FROM car_trims t
      JOIN brands b ON t.brand_id = b.id
      JOIN models m ON t.model_id = m.id
      JOIN powertrains pw ON t.id = pw.trim_id
      JOIN pricing p ON t.id = p.trim_id
      JOIN dealer_inventory inv ON t.id = inv.trim_id
      LEFT JOIN key_features kf ON t.id = kf.trim_id
      LEFT JOIN ai_recommendation_meta ai ON t.id = ai.trim_id
      LEFT JOIN trim_categories tc ON t.id = tc.trim_id
      LEFT JOIN categories c ON tc.category_id = c.id
      WHERE 1=1
    `;

    const conditions: string[] = [];
    const sqlParams: any[] = [];

    if (params.mode === 'rent') {
      conditions.push('inv.is_rentable = 1');
    }
    if (params.maxDailyRate !== undefined && params.maxDailyRate > 0) {
      conditions.push('inv.rental_daily_rate_usd <= ?');
      sqlParams.push(params.maxDailyRate);
    }
    if (params.category && params.category !== 'ALL') {
      conditions.push('LOWER(c.slug) = LOWER(?)');
      sqlParams.push(params.category);
    }
    if (params.brand && params.brand !== 'ALL') {
      conditions.push('LOWER(b.name) = LOWER(?)');
      sqlParams.push(params.brand);
    }
    if (params.model) {
      conditions.push('LOWER(m.name) = LOWER(?)');
      sqlParams.push(params.model);
    }
    if (params.bodyStyle && params.bodyStyle !== 'ALL') {
      conditions.push('LOWER(t.body_style) = LOWER(?)');
      sqlParams.push(params.bodyStyle);
    }
    if (params.fuelType && params.fuelType !== 'ALL') {
      conditions.push('LOWER(pw.fuel_type) = LOWER(?)');
      sqlParams.push(params.fuelType);
    }
    if (params.minPrice !== undefined && params.minPrice > 0) {
      conditions.push('inv.listing_price_usd >= ?');
      sqlParams.push(params.minPrice);
    }
    if (params.maxPrice !== undefined && params.maxPrice > 0) {
      conditions.push('inv.listing_price_usd <= ?');
      sqlParams.push(params.maxPrice);
    }
    if (params.minYear) {
      conditions.push('t.model_year >= ?');
      sqlParams.push(params.minYear);
    }
    if (params.maxYear) {
      conditions.push('t.model_year <= ?');
      sqlParams.push(params.maxYear);
    }
    if (params.minHp) {
      conditions.push('pw.power_hp >= ?');
      sqlParams.push(params.minHp);
    }
    if (params.drivetrain && params.drivetrain !== 'ALL') {
      conditions.push('pw.drivetrain = ?');
      sqlParams.push(params.drivetrain);
    }
    if (params.condition && params.condition !== 'ALL') {
      conditions.push('inv.condition = ?');
      sqlParams.push(params.condition);
    }
    if (params.status && params.status !== 'ALL') {
      conditions.push('inv.status = ?');
      sqlParams.push(params.status);
    } else if (!params.status) {
      conditions.push("inv.status = 'AVAILABLE'");
    }
    if (params.persona) {
      conditions.push('ai.lifestyle_tags LIKE ?');
      sqlParams.push(`%${params.persona}%`);
    }
    if (params.search && params.search.trim()) {
      const s = `%${params.search.trim()}%`;
      conditions.push('(b.name LIKE ? OR m.name LIKE ? OR t.trim_name LIKE ? OR inv.stock_number LIKE ?)');
      sqlParams.push(s, s, s, s);
    }

    const whereClause = conditions.length > 0 ? ' AND ' + conditions.join(' AND ') : '';
    query += whereClause + ' GROUP BY t.id';

    // Sort order
    let orderBy = 't.model_year DESC, inv.listing_price_usd ASC';
    if (params.sortBy === 'price_asc') {
      orderBy = 'inv.listing_price_usd ASC';
    } else if (params.sortBy === 'price_desc') {
      orderBy = 'inv.listing_price_usd DESC';
    } else if (params.sortBy === 'rental_rate_asc') {
      orderBy = 'inv.rental_daily_rate_usd ASC';
    } else if (params.sortBy === 'rental_rate_desc') {
      orderBy = 'inv.rental_daily_rate_usd DESC';
    } else if (params.sortBy === 'year_desc') {
      orderBy = 't.model_year DESC';
    } else if (params.sortBy === 'hp_desc') {
      orderBy = 'pw.power_hp DESC';
    } else if (params.sortBy === 'mpg_desc') {
      orderBy = 'fe.mpg_combined DESC';
    }

    query += ` ORDER BY ${orderBy} LIMIT ? OFFSET ?`;

    const countSql = countQueryPrefix + whereClause;
    const totalRow = db.prepare(countSql).get(...sqlParams) as unknown as { total: number };
    const total = totalRow ? totalRow.total : 0;

    const cars = db.prepare(query).all(...sqlParams, limit, offset) as unknown as CarTrim[];

    return {
      cars,
      total,
      page,
      limit,
    };
  },

  getCarById(id: number): CarTrim | null {
    const db = getDb();
    const query = `
      SELECT 
        t.id, t.id AS trim_id, t.generation_id, t.model_id, t.brand_id, t.trim_name, t.model_year,
        t.market_region, t.body_style, t.doors, t.seating_capacity, t.primary_image_url, t.image_urls,
        b.name AS brand, b.country_of_origin AS brand_country, b.logo_url AS brand_logo_url,
        m.name AS model,
        pw.fuel_type, pw.engine_description, pw.power_hp, pw.power_kw, pw.torque_nm, pw.torque_ft_lb,
        pw.transmission_type, pw.drivetrain, pw.zero_to_sixty_mph, pw.top_speed_mph, pw.battery_capacity_kwh, pw.electric_range_miles,
        dw.length_mm, dw.width_mm, dw.height_mm, dw.wheelbase_mm, dw.curb_weight_kg, dw.curb_weight_lbs, dw.cargo_capacity_liters, dw.cargo_capacity_cu_ft,
        p.price_usd, p.original_price, p.original_currency, p.is_price_fixed, p.price_type,
        inv.id AS inventory_id, inv.vin, inv.stock_number, inv.condition, inv.mileage,
        inv.listing_price_usd, inv.is_rentable, inv.rental_daily_rate_usd, inv.security_deposit_usd,
        inv.exterior_color, inv.interior_color, inv.status, inv.dealer_location,
        fe.mpg_combined, fe.mpg_city, fe.mpg_highway, fe.liters_per_100km,
        kf.has_apple_carplay, kf.has_android_auto, kf.has_adaptive_cruise, kf.has_lane_keep_assist,
        kf.has_blind_spot_monitor, kf.has_sunroof_moonroof, kf.has_leather_seats, kf.has_heated_seats,
        kf.has_ventilated_seats, kf.has_360_camera, kf.has_wireless_charging, kf.safety_rating_stars,
        ai.lifestyle_tags, ai.practicality_score, ai.performance_score, ai.fuel_economy_score, ai.luxury_score, ai.budget_friendly_score, ai.summary_description
      FROM car_trims t
      JOIN brands b ON t.brand_id = b.id
      JOIN models m ON t.model_id = m.id
      JOIN powertrains pw ON t.id = pw.trim_id
      JOIN pricing p ON t.id = p.trim_id
      JOIN dealer_inventory inv ON t.id = inv.trim_id
      LEFT JOIN dimensions_weights dw ON t.id = dw.trim_id
      LEFT JOIN fuel_efficiency fe ON t.id = fe.trim_id
      LEFT JOIN key_features kf ON t.id = kf.trim_id
      LEFT JOIN ai_recommendation_meta ai ON t.id = ai.trim_id
      WHERE t.id = ? OR inv.id = ?
      LIMIT 1
    `;
    const car = db.prepare(query).get(id, id) as unknown as CarTrim | undefined;
    return car || null;
  },

  getFeaturedCars(limit = 6): CarTrim[] {
    const db = getDb();
    const query = `
      SELECT 
        t.id, t.id AS trim_id, t.model_id, t.brand_id, t.trim_name, t.model_year,
        t.body_style, t.seating_capacity, t.primary_image_url,
        b.name AS brand, b.logo_url AS brand_logo_url,
        m.name AS model,
        pw.fuel_type, pw.power_hp, pw.drivetrain, pw.zero_to_sixty_mph,
        p.price_usd,
        inv.id AS inventory_id, inv.vin, inv.stock_number, inv.condition, inv.mileage,
        inv.listing_price_usd, inv.status, inv.exterior_color,
        fe.mpg_combined,
        ai.lifestyle_tags, ai.summary_description
      FROM car_trims t
      JOIN brands b ON t.brand_id = b.id
      JOIN models m ON t.model_id = m.id
      JOIN powertrains pw ON t.id = pw.trim_id
      JOIN pricing p ON t.id = p.trim_id
      JOIN dealer_inventory inv ON t.id = inv.trim_id
      LEFT JOIN fuel_efficiency fe ON t.id = fe.trim_id
      LEFT JOIN ai_recommendation_meta ai ON t.id = ai.trim_id
      WHERE inv.status = 'AVAILABLE'
      GROUP BY m.id
      ORDER BY p.price_usd DESC, t.model_year DESC
      LIMIT ?
    `;
    return db.prepare(query).all(limit) as unknown as CarTrim[];
  },

  getPersonaRecommendations(persona: string, maxPrice?: number, limit = 6): CarTrim[] {
    const db = getDb();
    const personaMap: Record<string, { tag: string; sort: string }> = {
      family: { tag: 'Family Friendly', sort: 'ai.practicality_score DESC' },
      commuter: { tag: 'Daily Commuter', sort: 'ai.fuel_economy_score DESC' },
      performance: { tag: 'Performance & Sport', sort: 'ai.performance_score DESC' },
      luxury: { tag: 'Luxury Executive', sort: 'ai.luxury_score DESC' },
      budget: { tag: 'Budget Value', sort: 'ai.budget_friendly_score DESC' },
      eco: { tag: 'Eco Friendly', sort: 'ai.fuel_economy_score DESC' },
    };

    const target = personaMap[persona.toLowerCase()] || { tag: 'Family Friendly', sort: 'ai.practicality_score DESC' };

    let query = `
      SELECT 
        t.id, t.id AS trim_id, t.model_id, t.brand_id, t.trim_name, t.model_year,
        t.body_style, t.seating_capacity, t.primary_image_url,
        b.name AS brand, b.logo_url AS brand_logo_url,
        m.name AS model,
        pw.fuel_type, pw.power_hp, pw.drivetrain,
        p.price_usd,
        inv.id AS inventory_id, inv.vin, inv.stock_number, inv.condition, inv.mileage,
        inv.listing_price_usd, inv.status, inv.exterior_color,
        fe.mpg_combined,
        ai.lifestyle_tags, ai.practicality_score, ai.performance_score, ai.fuel_economy_score, ai.luxury_score, ai.summary_description
      FROM car_trims t
      JOIN brands b ON t.brand_id = b.id
      JOIN models m ON t.model_id = m.id
      JOIN powertrains pw ON t.id = pw.trim_id
      JOIN pricing p ON t.id = p.trim_id
      JOIN dealer_inventory inv ON t.id = inv.trim_id
      JOIN ai_recommendation_meta ai ON t.id = ai.trim_id
      LEFT JOIN fuel_efficiency fe ON t.id = fe.trim_id
      WHERE inv.status = 'AVAILABLE' AND ai.lifestyle_tags LIKE ?
    `;

    const params: any[] = [`%${target.tag}%`];
    if (maxPrice && maxPrice > 0) {
      query += ' AND inv.listing_price_usd <= ?';
      params.push(maxPrice);
    }

    query += ` GROUP BY m.id ORDER BY ${target.sort}, inv.listing_price_usd ASC LIMIT ?`;
    params.push(limit);

    return db.prepare(query).all(...params) as unknown as CarTrim[];
  },

  getCategories(): { id: number; slug: string; name: string; description: string; icon: string; color: string; sort_order: number; vehicle_count: number }[] {
    const db = getDb();
    return db.prepare(`
      SELECT c.*, COUNT(tc.trim_id) AS vehicle_count
      FROM categories c
      LEFT JOIN trim_categories tc ON c.id = tc.category_id
      LEFT JOIN dealer_inventory inv ON tc.trim_id = inv.trim_id AND inv.status = 'AVAILABLE'
      GROUP BY c.id
      ORDER BY c.sort_order ASC
    `).all() as unknown as { id: number; slug: string; name: string; description: string; icon: string; color: string; sort_order: number; vehicle_count: number }[];
  },

  getCarsByCategory(slug: string, page = 1, limit = 12): { cars: CarTrim[]; total: number; category: { slug: string; name: string; description: string; icon: string; color: string } | null } {
    const db = getDb();
    const category = db.prepare('SELECT * FROM categories WHERE slug = ?').get(slug) as { id: number; slug: string; name: string; description: string; icon: string; color: string } | undefined;
    if (!category) return { cars: [], total: 0, category: null };

    const offset = (page - 1) * limit;
    const baseSelect = `
      SELECT 
        t.id, t.id AS trim_id, t.model_id, t.brand_id, t.trim_name, t.model_year,
        t.body_style, t.seating_capacity, t.primary_image_url,
        b.name AS brand, b.logo_url AS brand_logo_url,
        m.name AS model,
        pw.fuel_type, pw.power_hp, pw.drivetrain, pw.zero_to_sixty_mph,
        p.price_usd,
        inv.id AS inventory_id, inv.vin, inv.stock_number, inv.condition, inv.mileage,
        inv.listing_price_usd, inv.status, inv.exterior_color,
        fe.mpg_combined,
        ai.lifestyle_tags, ai.summary_description
      FROM trim_categories tc
      JOIN car_trims t ON tc.trim_id = t.id
      JOIN brands b ON t.brand_id = b.id
      JOIN models m ON t.model_id = m.id
      JOIN powertrains pw ON t.id = pw.trim_id
      JOIN pricing p ON t.id = p.trim_id
      JOIN dealer_inventory inv ON t.id = inv.trim_id
      LEFT JOIN fuel_efficiency fe ON t.id = fe.trim_id
      LEFT JOIN ai_recommendation_meta ai ON t.id = ai.trim_id
      WHERE tc.category_id = ? AND inv.status = 'AVAILABLE'
    `;
    const totalRow = db.prepare(`SELECT COUNT(*) as total FROM trim_categories tc JOIN dealer_inventory inv ON tc.trim_id = inv.trim_id WHERE tc.category_id = ? AND inv.status = 'AVAILABLE'`).get(category.id) as { total: number };
    const cars = db.prepare(`${baseSelect} ORDER BY t.model_year DESC, inv.listing_price_usd ASC LIMIT ? OFFSET ?`).all(category.id, limit, offset) as unknown as CarTrim[];

    return { cars, total: totalRow?.total ?? 0, category };
  },

  compareCars(trimIds: number[]): CarTrim[] {
    if (!trimIds || trimIds.length === 0) return [];
    const db = getDb();
    const placeholders = trimIds.map(() => '?').join(',');
    const query = `
      SELECT 
        t.id, t.id AS trim_id, t.model_id, t.brand_id, t.trim_name, t.model_year,
        t.market_region, t.body_style, t.doors, t.seating_capacity, t.primary_image_url,
        b.name AS brand, b.country_of_origin AS brand_country, b.logo_url AS brand_logo_url,
        m.name AS model,
        pw.fuel_type, pw.engine_description, pw.power_hp, pw.power_kw, pw.torque_nm, pw.torque_ft_lb,
        pw.transmission_type, pw.drivetrain, pw.zero_to_sixty_mph, pw.top_speed_mph, pw.battery_capacity_kwh, pw.electric_range_miles,
        dw.length_mm, dw.width_mm, dw.height_mm, dw.curb_weight_kg, dw.cargo_capacity_liters,
        p.price_usd, p.original_price, p.original_currency,
        inv.id AS inventory_id, inv.vin, inv.stock_number, inv.condition, inv.mileage,
        inv.listing_price_usd, inv.status, inv.exterior_color, inv.interior_color,
        fe.mpg_combined, fe.liters_per_100km,
        kf.has_sunroof_moonroof, kf.has_leather_seats, kf.has_360_camera, kf.has_apple_carplay, kf.safety_rating_stars,
        ai.lifestyle_tags, ai.practicality_score, ai.performance_score, ai.fuel_economy_score, ai.luxury_score, ai.summary_description
      FROM car_trims t
      JOIN brands b ON t.brand_id = b.id
      JOIN models m ON t.model_id = m.id
      JOIN powertrains pw ON t.id = pw.trim_id
      JOIN pricing p ON t.id = p.trim_id
      JOIN dealer_inventory inv ON t.id = inv.trim_id
      LEFT JOIN dimensions_weights dw ON t.id = dw.trim_id
      LEFT JOIN fuel_efficiency fe ON t.id = fe.trim_id
      LEFT JOIN key_features kf ON t.id = kf.trim_id
      LEFT JOIN ai_recommendation_meta ai ON t.id = ai.trim_id
      WHERE t.id IN (${placeholders})
    `;
    return db.prepare(query).all(...trimIds) as unknown as CarTrim[];
  },
};
