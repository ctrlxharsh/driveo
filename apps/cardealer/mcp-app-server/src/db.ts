import { DatabaseSync } from 'node:sqlite';
import dotenv from 'dotenv';
import path from 'path';
import fs from 'fs';

dotenv.config();

function resolveDbPath(): string {
  if (process.env.DB_PATH && fs.existsSync(process.env.DB_PATH)) {
    return process.env.DB_PATH;
  }
  const candidate1 = path.resolve(__dirname, '../../car_database.sqlite');
  if (fs.existsSync(candidate1)) return candidate1;
  const candidate2 = path.resolve(process.cwd(), 'car_database.sqlite');
  if (fs.existsSync(candidate2)) return candidate2;
  const candidate3 = path.resolve(process.cwd(), '../car_database.sqlite');
  if (fs.existsSync(candidate3)) return candidate3;
  return process.env.DB_PATH || candidate1;
}

const dbPath = resolveDbPath();
export const db = new DatabaseSync(dbPath);

export interface FilterParams {
  transaction_type?: 'BUY' | 'RENT' | string;
  min_price?: number;
  max_price?: number;
  body_style?: string;
  fuel_type?: string;
  min_horsepower?: number;
  brand?: string;
  seating_capacity?: number | string;
  min_torque?: number;
  drivetrain?: string;
  min_cargo_capacity?: number;
  min_towing_capacity?: number;
  max_zero_to_sixty?: number;
  has_apple_carplay?: boolean | number;
  has_sunroof?: boolean | number;
  has_heated_seats?: boolean | number;
  has_360_camera?: boolean | number;
  limit?: number;
  sort_by?: string;
}

export interface InventoryCar {
  inventory_id: number;
  trim_id: string;
  vin: string;
  stock_number?: string;
  dealer_location?: string;
  brand_name: string;
  model_name: string;
  trim_name: string;
  model_year: number;
  body_style: string;
  doors?: number;
  seating_capacity?: number;
  listing_price_usd: number;
  is_rentable: number;
  rental_daily_rate_usd: number;
  security_deposit_usd: number;
  exterior_color: string;
  interior_color: string;
  primary_image_url: string;
  horsepower: number;
  power_kw?: number;
  torque_nm?: number;
  torque_ft_lb?: number;
  displacement_cc?: number;
  displacement_liters?: number;
  cylinders?: number;
  transmission_type?: string;
  gears?: number;
  drivetrain?: string;
  zero_to_sixty_mph?: number;
  top_speed_mph?: number;
  battery_capacity_kwh?: number;
  electric_range_miles?: number;
  length_mm?: number;
  width_mm?: number;
  height_mm?: number;
  wheelbase_mm?: number;
  ground_clearance_mm?: number;
  curb_weight_kg?: number;
  curb_weight_lbs?: number;
  cargo_capacity_liters?: number;
  towing_capacity_lbs?: number;
  mpg_combined?: number;
  mpg_city?: number;
  mpg_highway?: number;
  co2_emissions_g_km?: number;
  safety_rating_stars?: number;
  airbag_count?: number;
  has_apple_carplay?: number;
  has_android_auto?: number;
  has_sunroof_moonroof?: number;
  has_heated_seats?: number;
  has_360_camera?: number;
  fuel_type: string;
  status: string;
}

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  role: 'dealer' | 'user';
  image?: string;
}

// ==================== AUTH DATABASE HELPERS ====================

export function getAllUsers(): UserAccount[] {
  const stmt = db.prepare(`SELECT id, name, email, role, image FROM user`);
  return stmt.all() as unknown as UserAccount[];
}

export function getUserByEmail(email: string): UserAccount | null {
  const stmt = db.prepare(`SELECT id, name, email, role, image FROM user WHERE email = ?`);
  return (stmt.get(email) as unknown as UserAccount) || null;
}

export function createOrGetUser(name: string, email: string, role: 'dealer' | 'user' = 'user'): UserAccount {
  let user = getUserByEmail(email);
  if (!user) {
    const id = `usr_${Date.now().toString(36)}`;
    const image = `https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80`;
    const now = Date.now();
    const insertStmt = db.prepare(`
      INSERT INTO user (id, name, email, role, image, emailVerified, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, ?, 1, ?, ?)
    `);
    insertStmt.run(id, name, email, role, image, now, now);
    user = { id, name, email, role, image };
  }
  return user;
}

export function createAuthSession(userId: string): { token: string; expiresAt: number } {
  const token = `sess_${Math.random().toString(36).substring(2)}_${Date.now()}`;
  const expiresAt = Date.now() + 1000 * 60 * 60 * 24 * 7; // 7 Days
  const now = Date.now();

  const insertStmt = db.prepare(`
    INSERT INTO session (id, userId, token, expiresAt, ipAddress, userAgent, createdAt, updatedAt)
    VALUES (?, ?, ?, ?, '127.0.0.1', 'Car-Matchmaker-Chat Client', ?, ?)
  `);
  insertStmt.run(`sid_${now}_${Math.floor(Math.random()*1000)}`, userId, token, expiresAt, now, now);

  return { token, expiresAt };
}

export function validateAuthSession(token: string): UserAccount | null {
  const stmt = db.prepare(`
    SELECT u.id, u.name, u.email, u.role, u.image
    FROM session s
    JOIN user u ON s.userId = u.id
    WHERE s.token = ? AND s.expiresAt > ?
  `);
  return (stmt.get(token, Date.now()) as unknown as UserAccount) || null;
}

// ==================== CAR CATALOG HELPERS ====================

export function searchCars(params: FilterParams): InventoryCar[] {
  let query = `
    SELECT 
      i.id as inventory_id,
      t.id as trim_id,
      i.vin,
      i.stock_number,
      i.dealer_location,
      b.name as brand_name,
      m.name as model_name,
      t.trim_name,
      t.model_year,
      t.body_style,
      t.doors,
      COALESCE(t.seating_capacity, 5) as seating_capacity,
      i.listing_price_usd,
      i.is_rentable,
      i.rental_daily_rate_usd,
      i.security_deposit_usd,
      i.exterior_color,
      i.interior_color,
      t.primary_image_url,
      COALESCE(p.power_hp, 250) as horsepower,
      p.power_kw,
      COALESCE(p.torque_nm, 350) as torque_nm,
      COALESCE(p.torque_ft_lb, 258) as torque_ft_lb,
      p.displacement_cc,
      p.displacement_liters,
      p.cylinders,
      COALESCE(p.transmission_type, 'Automatic') as transmission_type,
      p.gears,
      COALESCE(p.drivetrain, 'AWD') as drivetrain,
      COALESCE(p.zero_to_sixty_mph, 5.8) as zero_to_sixty_mph,
      p.top_speed_mph,
      p.battery_capacity_kwh,
      p.electric_range_miles,
      dw.length_mm,
      dw.width_mm,
      dw.height_mm,
      dw.wheelbase_mm,
      dw.ground_clearance_mm,
      dw.curb_weight_kg,
      dw.curb_weight_lbs,
      COALESCE(dw.cargo_capacity_liters, 480) as cargo_capacity_liters,
      COALESCE(dw.towing_capacity_lbs, 3500) as towing_capacity_lbs,
      fe.mpg_combined,
      fe.mpg_city,
      fe.mpg_highway,
      fe.co2_emissions_g_km,
      COALESCE(kf.safety_rating_stars, 5) as safety_rating_stars,
      COALESCE(kf.airbag_count, 8) as airbag_count,
      COALESCE(kf.has_apple_carplay, 0) as has_apple_carplay,
      COALESCE(kf.has_android_auto, 0) as has_android_auto,
      COALESCE(kf.has_sunroof_moonroof, 0) as has_sunroof_moonroof,
      COALESCE(kf.has_heated_seats, 0) as has_heated_seats,
      COALESCE(kf.has_360_camera, 0) as has_360_camera,
      COALESCE(p.fuel_type, 'Gasoline') as fuel_type,
      i.status
    FROM dealer_inventory i
    JOIN car_trims t ON i.trim_id = t.id
    JOIN brands b ON t.brand_id = b.id
    JOIN models m ON t.model_id = m.id
    LEFT JOIN powertrains p ON p.trim_id = t.id
    LEFT JOIN dimensions_weights dw ON dw.trim_id = t.id
    LEFT JOIN fuel_efficiency fe ON fe.trim_id = t.id
    LEFT JOIN key_features kf ON kf.trim_id = t.id
    WHERE i.status = 'AVAILABLE'
  `;

  const sqlParams: any[] = [];

  const isRent = params.transaction_type === 'RENT';

  if (isRent) {
    query += ` AND i.is_rentable = 1`;
    if (params.min_price) {
      query += ` AND i.rental_daily_rate_usd >= ?`;
      sqlParams.push(params.min_price);
    }
    if (params.max_price) {
      query += ` AND i.rental_daily_rate_usd <= ?`;
      sqlParams.push(params.max_price);
    }
  } else {
    if (params.min_price) {
      query += ` AND i.listing_price_usd >= ?`;
      sqlParams.push(params.min_price);
    }
    if (params.max_price) {
      query += ` AND i.listing_price_usd <= ?`;
      sqlParams.push(params.max_price);
    }
  }

  if (params.body_style && params.body_style !== 'All') {
    query += ` AND (t.body_style LIKE ? OR ? = '')`;
    sqlParams.push(`%${params.body_style}%`, params.body_style);
  }

  if (params.fuel_type && params.fuel_type !== 'All') {
    query += ` AND (COALESCE(p.fuel_type, '') LIKE ? OR ? = '')`;
    sqlParams.push(`%${params.fuel_type}%`, params.fuel_type);
  }

  if (params.min_horsepower) {
    query += ` AND COALESCE(p.power_hp, 0) >= ?`;
    sqlParams.push(params.min_horsepower);
  }

  if (params.brand && params.brand !== 'All') {
    query += ` AND b.name LIKE ?`;
    sqlParams.push(`%${params.brand}%`);
  }

  if (params.seating_capacity && params.seating_capacity !== 'All') {
    const seatVal = Number(params.seating_capacity);
    if (!isNaN(seatVal)) {
      query += ` AND COALESCE(t.seating_capacity, 5) >= ?`;
      sqlParams.push(seatVal);
    }
  }

  if (params.min_torque) {
    query += ` AND COALESCE(p.torque_nm, 0) >= ?`;
    sqlParams.push(params.min_torque);
  }

  if (params.drivetrain && params.drivetrain !== 'All') {
    query += ` AND COALESCE(p.drivetrain, '') LIKE ?`;
    sqlParams.push(`%${params.drivetrain}%`);
  }

  if (params.min_cargo_capacity) {
    query += ` AND COALESCE(dw.cargo_capacity_liters, 0) >= ?`;
    sqlParams.push(params.min_cargo_capacity);
  }

  if (params.min_towing_capacity) {
    query += ` AND COALESCE(dw.towing_capacity_lbs, 0) >= ?`;
    sqlParams.push(params.min_towing_capacity);
  }

  if (params.max_zero_to_sixty) {
    query += ` AND COALESCE(p.zero_to_sixty_mph, 10) <= ?`;
    sqlParams.push(params.max_zero_to_sixty);
  }

  if (params.has_apple_carplay) {
    query += ` AND COALESCE(kf.has_apple_carplay, 0) = 1`;
  }
  if (params.has_sunroof) {
    query += ` AND COALESCE(kf.has_sunroof_moonroof, 0) = 1`;
  }
  if (params.has_heated_seats) {
    query += ` AND COALESCE(kf.has_heated_seats, 0) = 1`;
  }
  if (params.has_360_camera) {
    query += ` AND COALESCE(kf.has_360_camera, 0) = 1`;
  }

  const limit = params.limit || 12;
  let orderByClause = '';
  const sortBy = params.sort_by;

  if (sortBy === 'price_desc' || sortBy === 'highest_price') {
    orderByClause = isRent ? 'i.rental_daily_rate_usd DESC' : 'i.listing_price_usd DESC';
  } else if (sortBy === 'price_asc' || sortBy === 'lowest_price' || sortBy === 'cheapest') {
    orderByClause = isRent ? 'i.rental_daily_rate_usd ASC' : 'i.listing_price_usd ASC';
  } else if (sortBy === 'hp_desc' || sortBy === 'power_desc' || sortBy === 'horsepower_desc') {
    orderByClause = 'COALESCE(p.power_hp, 0) DESC';
  } else if (sortBy === 'hp_asc' || sortBy === 'power_asc' || sortBy === 'horsepower_asc') {
    orderByClause = 'COALESCE(p.power_hp, 0) ASC';
  } else if (sortBy === 'year_desc' || sortBy === 'newest') {
    orderByClause = 't.model_year DESC';
  } else if (sortBy === 'zero_to_sixty_asc' || sortBy === 'fastest' || sortBy === 'speed') {
    orderByClause = 'COALESCE(p.zero_to_sixty_mph, 99) ASC';
  } else if (sortBy === 'torque_desc') {
    orderByClause = 'COALESCE(p.torque_nm, 0) DESC';
  } else {
    orderByClause = isRent ? 'i.rental_daily_rate_usd ASC' : 'i.listing_price_usd ASC';
  }

  const finalQuery = query + ` ORDER BY ${orderByClause} LIMIT ?`;
  const stmt = db.prepare(finalQuery);
  const results = stmt.all(...sqlParams, limit) as unknown as InventoryCar[];

  if (results.length > 0) {
    return results;
  }

  // Fallback: If 0 cars matched strict criteria, run relaxed query on brand/budget/body_style
  let fallbackQuery = `
    SELECT 
      i.id as inventory_id,
      t.id as trim_id,
      i.vin,
      i.stock_number,
      i.dealer_location,
      b.name as brand_name,
      m.name as model_name,
      t.trim_name,
      t.model_year,
      t.body_style,
      t.doors,
      COALESCE(t.seating_capacity, 5) as seating_capacity,
      i.listing_price_usd,
      i.is_rentable,
      i.rental_daily_rate_usd,
      i.security_deposit_usd,
      i.exterior_color,
      i.interior_color,
      t.primary_image_url,
      COALESCE(p.power_hp, 250) as horsepower,
      COALESCE(p.fuel_type, 'Gasoline') as fuel_type,
      i.status
    FROM dealer_inventory i
    JOIN car_trims t ON i.trim_id = t.id
    JOIN brands b ON t.brand_id = b.id
    JOIN models m ON t.model_id = m.id
    LEFT JOIN powertrains p ON p.trim_id = t.id
    WHERE i.status = 'AVAILABLE'
  `;
  const fbParams: any[] = [];
  if (isRent) {
    fallbackQuery += ` AND i.is_rentable = 1`;
  }
  if (params.brand && params.brand !== 'All') {
    fallbackQuery += ` AND b.name LIKE ?`;
    fbParams.push(`%${params.brand}%`);
  }
  if (params.body_style && params.body_style !== 'All') {
    fallbackQuery += ` AND t.body_style LIKE ?`;
    fbParams.push(`%${params.body_style}%`);
  }
  fallbackQuery += ` ORDER BY ${orderByClause} LIMIT ?`;
  fbParams.push(limit);

  return db.prepare(fallbackQuery).all(...fbParams) as unknown as InventoryCar[];
}

export function getCarById(inventoryId: number): InventoryCar | null {
  const query = `
    SELECT 
      i.id as inventory_id,
      t.id as trim_id,
      i.vin,
      b.name as brand_name,
      m.name as model_name,
      t.trim_name,
      t.model_year,
      t.body_style,
      i.listing_price_usd,
      i.is_rentable,
      i.rental_daily_rate_usd,
      i.security_deposit_usd,
      i.exterior_color,
      i.interior_color,
      t.primary_image_url,
      COALESCE(p.power_hp, 250) as horsepower,
      COALESCE(p.fuel_type, 'Gasoline') as fuel_type,
      i.status
    FROM dealer_inventory i
    JOIN car_trims t ON i.trim_id = t.id
    JOIN brands b ON t.brand_id = b.id
    JOIN models m ON t.model_id = m.id
    LEFT JOIN powertrains p ON p.trim_id = t.id
    WHERE i.id = ?
  `;

  const stmt = db.prepare(query);
  return (stmt.get(inventoryId) as unknown as InventoryCar) || null;
}

export function recordTransaction(data: {
  inventory_id: number;
  trim_id: string;
  transaction_type: 'RENT' | 'BUY';
  total_amount_usd: number;
  payment_method: string;
  customer_email: string;
  customer_name: string;
  user_id?: string;
  customer_phone?: string;
  rental_days?: number;
}): { order_id: string; date: string } {
  const orderId = `ORD-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`;
  const now = new Date().toISOString();
  
  // Create or get user account in SQLite user table
  const user = createOrGetUser(data.customer_name, data.customer_email);
  const userId = data.user_id || user.id;

  // Mark inventory as SOLD
  const updateStmt = db.prepare(`UPDATE dealer_inventory SET status = 'SOLD' WHERE id = ?`);
  updateStmt.run(data.inventory_id);

  if (data.transaction_type === 'BUY') {
    const insertStmt = db.prepare(`
      INSERT INTO user_purchases (user_id, inventory_id, trim_id, purchase_price_usd, purchase_date, status, payment_method, notes)
      VALUES (?, ?, ?, ?, ?, 'COMPLETED', ?, ?)
    `);
    insertStmt.run(
      userId,
      data.inventory_id,
      data.trim_id,
      data.total_amount_usd,
      now,
      data.payment_method,
      `Customer: ${data.customer_name} (${data.customer_email})`
    );
  } else {
    const insertRentalStmt = db.prepare(`
      INSERT INTO car_rentals (rental_code, user_id, inventory_id, start_date, end_date, total_days, daily_rate_usd, rental_total_usd, total_paid_usd, status, payment_method, transaction_id)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?)
    `);
    const totalDays = data.rental_days || 30;
    insertRentalStmt.run(
      orderId,
      userId,
      data.inventory_id,
      now,
      new Date(Date.now() + totalDays * 86400000).toISOString(),
      totalDays,
      Math.round(data.total_amount_usd / totalDays),
      data.total_amount_usd,
      data.total_amount_usd,
      data.payment_method,
      orderId
    );
  }

  return { order_id: orderId, date: now };
}

// ==================== BRAND-SCOPED CATALOG & SPEC HELPERS ====================

export interface BrandModelSummary {
  model_id: number;
  model_name: string;
  brand_name: string;
  segment?: string;
  available_trims_count: number;
  starting_price_usd: number;
  max_horsepower: number;
}

export interface BrandInfo {
  id: number;
  name: string;
  origin_country?: string;
  website_url?: string;
  logo_url?: string;
  available_cars_count: number;
}

export function getDealershipBrands(): BrandInfo[] {
  const query = `
    SELECT 
      b.id,
      b.name,
      b.origin_country,
      b.website_url,
      COUNT(i.id) as available_cars_count
    FROM brands b
    LEFT JOIN car_trims t ON t.brand_id = b.id
    LEFT JOIN dealer_inventory i ON i.trim_id = t.id AND i.status = 'AVAILABLE'
    GROUP BY b.id
    ORDER BY b.name ASC
  `;
  const stmt = db.prepare(query);
  return stmt.all() as unknown as BrandInfo[];
}

export function getBrandModels(brandName: string): BrandModelSummary[] {
  const query = `
    SELECT 
      m.id as model_id,
      m.name as model_name,
      b.name as brand_name,
      m.vehicle_class as segment,
      COUNT(DISTINCT t.id) as available_trims_count,
      COALESCE(MIN(p.price_usd), 30000) as starting_price_usd,
      COALESCE(MAX(pw.power_hp), 250) as max_horsepower
    FROM models m
    JOIN brands b ON m.brand_id = b.id
    JOIN car_trims t ON m.id = t.model_id
    LEFT JOIN pricing p ON t.id = p.trim_id
    LEFT JOIN powertrains pw ON t.id = pw.trim_id
    WHERE LOWER(b.name) = LOWER(?)
    GROUP BY m.id
    ORDER BY m.name ASC
  `;
  const stmt = db.prepare(query);
  return stmt.all(brandName) as unknown as BrandModelSummary[];
}

export function searchBrandCars(brandName: string, params: FilterParams): InventoryCar[] {
  return searchCars({
    ...params,
    brand: brandName
  });
}

export function getBrandCarSpecs(trimId: number, brandName?: string): any | null {
  let query = `
    SELECT 
      t.id as trim_id,
      t.model_year,
      b.name as brand_name,
      m.name as model_name,
      t.trim_name,
      t.body_style,
      t.doors,
      t.seating_capacity,
      pw.fuel_type,
      pw.power_hp,
      pw.power_kw,
      pw.torque_nm,
      pw.torque_ft_lb,
      pw.displacement_liters,
      pw.cylinders,
      pw.transmission_type,
      pw.gears,
      pw.drivetrain,
      pw.zero_to_sixty_mph,
      pw.top_speed_mph,
      pw.battery_capacity_kwh,
      pw.electric_range_miles,
      dw.length_mm,
      dw.width_mm,
      dw.height_mm,
      dw.wheelbase_mm,
      dw.ground_clearance_mm,
      dw.curb_weight_kg,
      dw.curb_weight_lbs,
      dw.cargo_capacity_liters,
      dw.towing_capacity_lbs,
      fe.mpg_combined,
      fe.mpg_city,
      fe.mpg_highway,
      fe.co2_emissions_g_km,
      p.price_usd as listing_price_usd,
      i.id as inventory_id,
      i.vin,
      i.stock_number,
      i.dealer_location,
      i.status,
      i.is_rentable,
      i.rental_daily_rate_usd,
      i.security_deposit_usd,
      t.primary_image_url
    FROM car_trims t
    JOIN brands b ON t.brand_id = b.id
    JOIN models m ON t.model_id = m.id
    LEFT JOIN powertrains pw ON t.id = pw.trim_id
    LEFT JOIN dimensions_weights dw ON t.id = dw.trim_id
    LEFT JOIN fuel_efficiency fe ON t.id = fe.trim_id
    LEFT JOIN pricing p ON t.id = p.trim_id
    LEFT JOIN dealer_inventory i ON t.id = i.trim_id
    WHERE t.id = ?
  `;
  const sqlParams: any[] = [trimId];
  if (brandName) {
    query += ` AND LOWER(b.name) = LOWER(?)`;
    sqlParams.push(brandName);
  }
  query += ` LIMIT 1`;

  const stmt = db.prepare(query);
  return stmt.get(...sqlParams) || null;
}
