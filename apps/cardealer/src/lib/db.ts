import { DatabaseSync } from 'node:sqlite';
import path from 'path';
import fs from 'fs';

function resolveDbPath(): string {
  if (process.env.DB_PATH && fs.existsSync(process.env.DB_PATH)) {
    return process.env.DB_PATH;
  }
  const cwdDb = path.resolve(process.cwd(), 'car_database.sqlite');
  if (fs.existsSync(cwdDb)) return cwdDb;
  const parentDb = path.resolve(process.cwd(), '..', '..', 'services', 'car-scraper', 'car_database.sqlite');
  if (fs.existsSync(parentDb)) return parentDb;
  return process.env.DB_PATH || cwdDb;
}

let dbInstance: DatabaseSync | null = null;

function wrapDb(db: DatabaseSync): DatabaseSync {
  return new Proxy(db, {
    get(target, prop, receiver) {
      if (prop === 'prepare') {
        return function (sql: string) {
          const stmt = target.prepare(sql);
          return new Proxy(stmt, {
            get(stmtTarget, stmtProp) {
              if (stmtProp === 'get') {
                return function (...args: any[]) {
                  const res = (stmtTarget as any).get(...args);
                  if (res && typeof res === 'object') {
                    Object.setPrototypeOf(res, Object.prototype);
                  }
                  return res;
                };
              }
              if (stmtProp === 'all') {
                return function (...args: any[]) {
                  const res = (stmtTarget as any).all(...args);
                  if (Array.isArray(res)) {
                    for (let i = 0; i < res.length; i++) {
                      if (res[i] && typeof res[i] === 'object') {
                        Object.setPrototypeOf(res[i], Object.prototype);
                      }
                    }
                  }
                  return res;
                };
              }
              if (stmtProp === 'run') {
                return function (...args: any[]) {
                  const res = (stmtTarget as any).run(...args);
                  if (res && typeof res === 'object') {
                    Object.setPrototypeOf(res, Object.prototype);
                  }
                  return res;
                };
              }
              const val = (stmtTarget as any)[stmtProp];
              return typeof val === 'function' ? val.bind(stmtTarget) : val;
            },
          });
        };
      }
      const val = (target as any)[prop];
      return typeof val === 'function' ? val.bind(target) : val;
    },
  }) as DatabaseSync;
}

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    const targetPath = resolveDbPath();
    if (!fs.existsSync(targetPath)) {
      const parentPath = path.resolve(process.cwd(), '..', '..', 'services', 'car-scraper', 'car_database.sqlite');
      if (fs.existsSync(parentPath)) {
        fs.copyFileSync(parentPath, targetPath);
      }
    }

    const rawDb = new DatabaseSync(targetPath);
    initDb(rawDb);
    dbInstance = wrapDb(rawDb);
  }
  return dbInstance;
}

function initDb(db: DatabaseSync) {
  // Better Auth & User Management tables
  db.exec(`
    CREATE TABLE IF NOT EXISTS user (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      emailVerified INTEGER NOT NULL DEFAULT 0,
      image TEXT,
      role TEXT NOT NULL DEFAULT 'user',
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS session (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      token TEXT NOT NULL UNIQUE,
      expiresAt INTEGER NOT NULL,
      ipAddress TEXT,
      userAgent TEXT,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS account (
      id TEXT PRIMARY KEY,
      userId TEXT NOT NULL,
      accountId TEXT NOT NULL,
      providerId TEXT NOT NULL,
      password TEXT,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL
    );

    -- Customer Garage / Purchased vehicles table
    CREATE TABLE IF NOT EXISTS user_purchases (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id TEXT NOT NULL,
      inventory_id INTEGER NOT NULL,
      trim_id INTEGER NOT NULL,
      purchase_price_usd REAL NOT NULL,
      purchase_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      status TEXT NOT NULL DEFAULT 'COMPLETED',
      payment_method TEXT DEFAULT 'INSTANT_ONE_CLICK',
      notes TEXT
    );

    -- Active & Past Car Rentals table
    CREATE TABLE IF NOT EXISTS car_rentals (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      rental_code TEXT UNIQUE NOT NULL,
      user_id TEXT NOT NULL,
      inventory_id INTEGER NOT NULL,
      start_date TEXT NOT NULL,
      end_date TEXT NOT NULL,
      total_days INTEGER NOT NULL,
      daily_rate_usd REAL NOT NULL,
      rental_total_usd REAL NOT NULL,
      security_deposit_usd REAL NOT NULL DEFAULT 500.00,
      insurance_addon_usd REAL DEFAULT 0.00,
      total_paid_usd REAL NOT NULL,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      deposit_status TEXT NOT NULL DEFAULT 'HELD',
      payment_method TEXT DEFAULT 'CARD',
      transaction_id TEXT,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
  `);

  // Migrate dealer_inventory schema for rental fields if needed
  try {
    db.exec(`ALTER TABLE dealer_inventory ADD COLUMN is_rentable INTEGER DEFAULT 0;`);
  } catch {}
  try {
    db.exec(`ALTER TABLE dealer_inventory ADD COLUMN rental_daily_rate_usd REAL DEFAULT 0.0;`);
  } catch {}
  try {
    db.exec(`ALTER TABLE dealer_inventory ADD COLUMN security_deposit_usd REAL DEFAULT 500.0;`);
  } catch {}
  try {
    db.exec(`UPDATE brands SET logo_url = '/Chevrolet-logo.png' WHERE LOWER(slug) = 'chevrolet' OR LOWER(name) = 'chevrolet';`);
  } catch {}

  // Seed rental attributes for available dealer inventory if not set yet
  const rentalCheck = db.prepare('SELECT COUNT(*) as n FROM dealer_inventory WHERE is_rentable = 1').get() as { n: number };
  if (rentalCheck.n === 0) {
    db.exec(`
      UPDATE dealer_inventory
      SET is_rentable = 1,
          rental_daily_rate_usd = CASE
            WHEN listing_price_usd >= 100000 THEN 299.0
            WHEN listing_price_usd >= 60000 THEN 175.0
            WHEN listing_price_usd >= 40000 THEN 115.0
            WHEN listing_price_usd >= 25000 THEN 75.0
            ELSE 49.0
          END,
          security_deposit_usd = CASE
            WHEN listing_price_usd >= 80000 THEN 1000.0
            ELSE 500.0
          END
      WHERE id % 2 = 1 AND status = 'AVAILABLE';
    `);
  }

  // Marketplace Categories
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      name TEXT NOT NULL,
      description TEXT,
      icon TEXT,
      color TEXT,
      sort_order INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS trim_categories (
      trim_id INTEGER NOT NULL REFERENCES car_trims(id) ON DELETE CASCADE,
      category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
      PRIMARY KEY (trim_id, category_id)
    );
  `);

  // Seed categories if empty
  const catCount = db.prepare('SELECT COUNT(*) as n FROM categories').get() as { n: number };
  if (catCount.n === 0) {
    const cats = [
      { slug: 'suvs',         name: 'SUVs & Crossovers',    description: 'Spacious, capable, and versatile sport utility vehicles',      icon: 'Shield', color: '#2563eb', sort_order: 1 },
      { slug: 'sedans',       name: 'Sedans',               description: 'Refined 4-door saloons for daily driving and executive travel', icon: 'Car', color: '#4f46e5', sort_order: 2 },
      { slug: 'sports',       name: 'Sports & Coupes',      description: 'High-performance coupes and convertibles built for driving thrill', icon: 'Flame', color: '#dc2626', sort_order: 3 },
      { slug: 'trucks',       name: 'Pickup Trucks',        description: 'Heavy-duty and mid-size trucks ready for work and adventure',   icon: 'Truck', color: '#d97706', sort_order: 4 },
      { slug: 'electric',     name: 'Electric Vehicles',   description: 'Zero-emission EVs for a sustainable, high-tech driving future', icon: 'Zap', color: '#059669', sort_order: 5 },
      { slug: 'eco-hybrid',   name: 'Eco & Hybrid',        description: 'Fuel-efficient hybrids and plug-ins that reduce your footprint', icon: 'Leaf', color: '#16a34a', sort_order: 6 },
      { slug: 'family',       name: 'Family Vehicles',     description: 'Minivans, wagons, and 7-seaters designed for family life',     icon: 'Users', color: '#7c3aed', sort_order: 7 },
      { slug: 'luxury',       name: 'Luxury & Premium',    description: 'Top-tier vehicles with the finest materials and technology',    icon: 'Crown', color: '#b45309', sort_order: 8 },
      { slug: 'performance',  name: 'High Performance',    description: 'Beasts with 400+ HP and blistering 0–60 times under 5 seconds', icon: 'Gauge', color: '#b91c1c', sort_order: 9 },
      { slug: 'budget',       name: 'Budget-Friendly',     description: 'Quality vehicles at accessible prices under $30,000',          icon: 'Tag', color: '#0284c7', sort_order: 10 },
    ];

    const insertCat = db.prepare(`
      INSERT INTO categories (slug, name, description, icon, color, sort_order)
      VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const c of cats) {
      insertCat.run(c.slug, c.name, c.description, c.icon, c.color, c.sort_order);
    }

    // Auto-assign trims to categories using smart SQL rules
    db.exec(`
      -- SUVs
      INSERT OR IGNORE INTO trim_categories (trim_id, category_id)
        SELECT t.id, (SELECT id FROM categories WHERE slug='suvs')
        FROM car_trims t WHERE t.body_style = 'SUV';

      -- Sedans
      INSERT OR IGNORE INTO trim_categories (trim_id, category_id)
        SELECT t.id, (SELECT id FROM categories WHERE slug='sedans')
        FROM car_trims t WHERE t.body_style = 'Sedan';

      -- Sports & Coupes
      INSERT OR IGNORE INTO trim_categories (trim_id, category_id)
        SELECT t.id, (SELECT id FROM categories WHERE slug='sports')
        FROM car_trims t WHERE t.body_style IN ('Coupe','Convertible');

      -- Pickup Trucks
      INSERT OR IGNORE INTO trim_categories (trim_id, category_id)
        SELECT t.id, (SELECT id FROM categories WHERE slug='trucks')
        FROM car_trims t WHERE t.body_style = 'Pickup Truck';

      -- Electric Vehicles
      INSERT OR IGNORE INTO trim_categories (trim_id, category_id)
        SELECT t.id, (SELECT id FROM categories WHERE slug='electric')
        FROM car_trims t
        JOIN powertrains pw ON t.id = pw.trim_id
        WHERE pw.fuel_type = 'Electric';

      -- Eco & Hybrid
      INSERT OR IGNORE INTO trim_categories (trim_id, category_id)
        SELECT t.id, (SELECT id FROM categories WHERE slug='eco-hybrid')
        FROM car_trims t
        JOIN powertrains pw ON t.id = pw.trim_id
        WHERE pw.fuel_type IN ('Plug-in Hybrid','Flex Fuel','Diesel');

      -- Family (Minivans, Wagons, Hatchbacks, large SUVs seating 6+)
      INSERT OR IGNORE INTO trim_categories (trim_id, category_id)
        SELECT t.id, (SELECT id FROM categories WHERE slug='family')
        FROM car_trims t
        WHERE t.body_style IN ('Van / Minivan','Wagon','Hatchback')
           OR (t.body_style = 'SUV' AND t.seating_capacity >= 6);

      -- Luxury (BMW brand OR luxury_score >= 7 from AI meta)
      INSERT OR IGNORE INTO trim_categories (trim_id, category_id)
        SELECT t.id, (SELECT id FROM categories WHERE slug='luxury')
        FROM car_trims t
        JOIN brands b ON t.brand_id = b.id
        LEFT JOIN ai_recommendation_meta ai ON t.id = ai.trim_id
        WHERE b.name = 'BMW' OR ai.luxury_score >= 7;

      -- High Performance (400+ HP)
      INSERT OR IGNORE INTO trim_categories (trim_id, category_id)
        SELECT t.id, (SELECT id FROM categories WHERE slug='performance')
        FROM car_trims t
        JOIN powertrains pw ON t.id = pw.trim_id
        WHERE pw.power_hp >= 400;

      -- Budget-Friendly (listed price <= 30000)
      INSERT OR IGNORE INTO trim_categories (trim_id, category_id)
        SELECT t.id, (SELECT id FROM categories WHERE slug='budget')
        FROM car_trims t
        JOIN dealer_inventory inv ON t.id = inv.trim_id
        WHERE inv.listing_price_usd <= 30000;
    `);
  }

  // Seed default Demo Accounts if they don't already exist
  const now = Date.now();
  const dealerCheck = db.prepare('SELECT id FROM user WHERE email = ?');
  const dealerExists = dealerCheck.get('ctrlxharsh@gmail.com') || dealerCheck.get('dealer@cardealer.com');
  if (!dealerExists) {
    db.prepare(`
      INSERT INTO user (id, name, email, emailVerified, role, createdAt, updatedAt, image)
      VALUES (?, ?, ?, 1, 'dealer', ?, ?, ?)
    `).run(
      'usr_dealer_alex_vance',
      'Alex Vance (Dealer Principal)',
      'ctrlxharsh@gmail.com',
      now,
      now,
      'https://images.unsplash.com/photo-1560250097-0b93528c311a?w=150&auto=format&fit=crop&q=80'
    );
  }

  const buyerCheck = db.prepare('SELECT id FROM user WHERE email = ?');
  const buyerExists = buyerCheck.get('harsh.awasthik@gmail.com');
  if (!buyerExists) {
    db.prepare(`
      INSERT INTO user (id, name, email, emailVerified, role, createdAt, updatedAt, image)
      VALUES (?, ?, ?, 1, 'user', ?, ?, ?)
    `).run(
      'usr_buyer_sarah_chen',
      'Sarah Chen (Vehicle Buyer)',
      'harsh.awasthik@gmail.com',
      now,
      now,
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
    );
  }

  // Seed default active Better-Auth sessions for testing
  const futureExpiry = Date.now() + 1000 * 60 * 60 * 24 * 365; // 1 year
  const sessCheck = db.prepare('SELECT id FROM session WHERE token = ?');
  if (!sessCheck.get('sess_buyer_demo')) {
    db.prepare(`
      INSERT INTO session (id, userId, token, expiresAt, ipAddress, userAgent, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, '127.0.0.1', 'Better-Auth Agent Client', ?, ?)
    `).run('sid_buyer_demo', 'usr_buyer_sarah_chen', 'sess_buyer_demo', futureExpiry, now, now);
  }
  if (!sessCheck.get('sess_dealer_demo')) {
    db.prepare(`
      INSERT INTO session (id, userId, token, expiresAt, ipAddress, userAgent, createdAt, updatedAt)
      VALUES (?, ?, ?, ?, '127.0.0.1', 'Better-Auth Dealer Client', ?, ?)
    `).run('sid_dealer_demo', 'usr_dealer_alex_vance', 'sess_dealer_demo', futureExpiry, now, now);
  }

  // Seed default Better-Auth account credentials (passwords)
  const accCheck = db.prepare("SELECT id FROM account WHERE userId = ? AND providerId = 'credential'");
  if (!accCheck.get('usr_buyer_sarah_chen')) {
    db.prepare(`
      INSERT INTO account (id, userId, accountId, providerId, password, createdAt, updatedAt)
      VALUES (?, ?, ?, 'credential', ?, ?, ?)
    `).run('acc_buyer_demo', 'usr_buyer_sarah_chen', 'harsh.awasthik@gmail.com', 'buyer123', now, now);
  }
  if (!accCheck.get('usr_dealer_alex_vance')) {
    db.prepare(`
      INSERT INTO account (id, userId, accountId, providerId, password, createdAt, updatedAt)
      VALUES (?, ?, ?, 'credential', ?, ?, ?)
    `).run('acc_dealer_demo', 'usr_dealer_alex_vance', 'ctrlxharsh@gmail.com', 'dealer123', now, now);
  }
}

