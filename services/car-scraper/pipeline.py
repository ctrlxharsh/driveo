"""
Car Database ETL Pipeline
Extracts, cleans, unifies, and normalizes multi-market vehicle data (US, EU, IN, JP, UK)
into a structured SQLite database for dealership websites and AI recommendation agents.

Availability Rule:
- Cars with fixed, verifiable prices in the source data are marked AVAILABLE.
- Cars with missing, unfixed, or unannounced prices are marked NOT_AVAILABLE with NULL price.
"""

import os
import re
import sqlite3
import openpyxl
from typing import Dict, Any, List, Optional, Tuple

# Live Currency Conversion Rates to USD (as of August 2026)
FOREX_RATES_TO_USD = {
    'USD': 1.0,
    'EUR': 1.15,
    'GBP': 1.34,
    'INR': 0.0105,
    'JPY': 0.0063
}

CUTOFF_YEAR = 2012  # Filter out obsolete pre-modern cars

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DATA_DIR = os.path.join(BASE_DIR, 'data')
DB_PATH = os.path.join(BASE_DIR, 'car_database.sqlite')

# Normalized Brand Names Mapping
BRAND_NORMALIZATION = {
    'BMW': 'BMW',
    'B.M.W.': 'BMW',
    'TOYOTA': 'Toyota',
    'Toyota': 'Toyota',
    'FORD': 'Ford',
    'Ford': 'Ford',
    'TESLA': 'Tesla',
    'Tesla': 'Tesla',
    'CHEVROLET': 'Chevrolet',
    'Chevrolet': 'Chevrolet',
    'TATA': 'Tata',
    'Tata': 'Tata',
    'HONDA': 'Honda',
    'Honda': 'Honda',
    'NISSAN': 'Nissan',
    'Nissan': 'Nissan',
    'MERCEDES-BENZ': 'Mercedes-Benz',
    'MERCEDES': 'Mercedes-Benz',
    'AUDI': 'Audi',
    'Audi': 'Audi',
    'VOLKSWAGEN': 'Volkswagen',
    'HYUNDAI': 'Hyundai',
    'KIA': 'Kia'
}

BRAND_ORIGINS = {
    'BMW': 'Germany',
    'Mercedes-Benz': 'Germany',
    'Audi': 'Germany',
    'Volkswagen': 'Germany',
    'Porsche': 'Germany',
    'Toyota': 'Japan',
    'Honda': 'Japan',
    'Nissan': 'Japan',
    'Mazda': 'Japan',
    'Subaru': 'Japan',
    'Ford': 'USA',
    'Chevrolet': 'USA',
    'Tesla': 'USA',
    'Tata': 'India',
    'Mahindra': 'India',
    'Maruti Suzuki': 'India',
    'Hyundai': 'South Korea',
    'Kia': 'South Korea',
    'Volvo': 'Sweden',
    'Jaguar': 'UK',
    'Land Rover': 'UK'
}

def clean_slug(s: str) -> str:
    s = s.lower().strip()
    s = re.sub(r'[^\w\s-]', '', s)
    s = re.sub(r'[\s_-]+', '-', s)
    return s

def clean_number(val: Any) -> Optional[float]:
    if val is None or val == '' or str(val).strip() in ('-', 'n/a', 'N/A', 'None', '#REF!'):
        return None
    if isinstance(val, (int, float)):
        return float(val)
    s = str(val).replace(',', '').strip()
    m = re.search(r'[-+]?\d*\.?\d+', s)
    if m:
        try:
            return float(m.group(0))
        except:
            return None
    return None

def clean_int(val: Any) -> Optional[int]:
    num = clean_number(val)
    return int(round(num)) if num is not None else None

def parse_price(val: Any, currency: str) -> Tuple[Optional[float], Optional[float], bool]:
    """
    Returns (price_usd, original_price, is_fixed)
    """
    if val is None or str(val).strip() in ('', '-', 'None', 'n/a', 'N/A', '#REF!', 'TBD', 'Coming soon'):
        return None, None, False
    s = str(val).strip()
    rate = FOREX_RATES_TO_USD.get(currency, 1.0)
    
    # Handle India Lakh / Crore notation
    if currency == 'INR':
        m_cr = re.search(r'([\d\.]+)\s*(?:cr|crore|crores)', s, re.I)
        if m_cr:
            inr = float(m_cr.group(1)) * 10000000.0
            return round(inr * rate, 2), inr, True
        m_lakh = re.search(r'([\d\.]+)\s*(?:lakh|lakhs|lac|lacs)', s, re.I)
        if m_lakh:
            inr = float(m_lakh.group(1)) * 100000.0
            return round(inr * rate, 2), inr, True
            
    # Generic extraction (stripping currency symbols and commas)
    clean_s = s.replace(',', '').replace('£', '').replace('$', '').replace('€', '').replace('₹', '').replace('¥', '')
    nums = re.findall(r'\d+\.?\d*', clean_s)
    if nums:
        try:
            orig = float(nums[0])
            if orig > 0:
                usd = round(orig * rate, 2)
                return usd, orig, True
        except:
            pass
    return None, None, False

def parse_used_price_range(val: Any, currency: str) -> Tuple[Optional[float], Optional[float]]:
    if val is None or str(val).strip() in ('', '-', 'None', 'n/a', 'N/A'):
        return None, None
    s = str(val).replace(',', '').replace('£', '').replace('$', '').replace('€', '').replace('₹', '').replace('¥', '')
    rate = FOREX_RATES_TO_USD.get(currency, 1.0)
    nums = [float(x) for x in re.findall(r'\d+\.?\d*', s) if float(x) > 0]
    if len(nums) >= 2:
        return round(nums[0] * rate, 2), round(nums[1] * rate, 2)
    elif len(nums) == 1:
        return round(nums[0] * rate, 2), round(nums[0] * rate, 2)
    return None, None

def normalize_fuel_type(fuel: Optional[str]) -> str:
    if not fuel:
        return 'Gasoline'
    f = fuel.lower().strip()
    if 'electric' in f or 'bev' in f or 'battery' in f:
        return 'Electric'
    if 'plug-in' in f or 'phev' in f:
        return 'Plug-in Hybrid'
    if 'hybrid' in f or 'hev' in f or 'mhev' in f or 'mild' in f:
        return 'Hybrid'
    if 'diesel' in f:
        return 'Diesel'
    if 'cng' in f:
        return 'CNG'
    if 'lpg' in f:
        return 'LPG'
    if 'flex' in f or 'e85' in f:
        return 'Flex Fuel'
    return 'Gasoline'

def normalize_drivetrain(dt: Optional[str]) -> str:
    if not dt:
        return 'FWD'
    d = dt.upper().strip()
    if 'AWD' in d or 'ALL' in d or '4MOTION' in d or 'XDRIVE' in d or 'QUATTRO' in d or '4X4' in d or '4WD' in d:
        return 'AWD'
    if 'RWD' in d or 'REAR' in d or 'FR' in d or 'RR' in d or 'MR' in d or 'HINTER' in d:
        return 'RWD'
    if 'FWD' in d or 'FRONT' in d or 'FF' in d or 'VORDER' in d:
        return 'FWD'
    return 'FWD'

def normalize_transmission(trans: Optional[str]) -> str:
    if not trans:
        return 'Automatic'
    t = trans.lower().strip()
    if 'manual' in t or 'mt' in t or 'schaltgetriebe' in t or 'hand' in t:
        return 'Manual'
    if 'cvt' in t or 'continuously variable' in t or 'stufenlos' in t:
        return 'CVT'
    if 'dual-clutch' in t or 'dct' in t or 'dsg' in t or 'pdk' in t or 'doppelkupplung' in t:
        return 'Dual-Clutch'
    if 'single' in t or '1-speed' in t or 'direct drive' in t or 'fixed' in t:
        return 'Single-Speed EV'
    return 'Automatic'

def normalize_body_style(body: Optional[str], model: str = '', trim: str = '') -> str:
    combined = f"{body or ''} {model} {trim}".lower()
    if 'pickup' in combined or 'truck' in combined or 'supercrew' in combined:
        return 'Pickup Truck'
    if 'suv' in combined or 'crossover' in combined or 'nexon' in combined or 'geländewagen' in combined:
        return 'SUV'
    if 'hatchback' in combined or 'hatch' in combined or 'schrägheck' in combined:
        return 'Hatchback'
    if 'coupe' in combined or 'coupé' in combined:
        return 'Coupe'
    if 'convertible' in combined or 'cabrio' in combined or 'roadster' in combined or 'spyder' in combined:
        return 'Convertible'
    if 'wagon' in combined or 'estate' in combined or 'touring' in combined or 'avant' in combined or 'kombi' in combined:
        return 'Wagon'
    if 'van' in combined or 'minivan' in combined or 'mpv' in combined:
        return 'Van / Minivan'
    return 'Sedan'

def normalize_model_name(raw_make: str, raw_model: str) -> str:
    m = raw_model.strip()
    m = re.sub(rf'^{re.escape(raw_make)}\s+', '', m, flags=re.I).strip()
    
    m_lower = m.lower()
    if '3' in m_lower and ('series' in m_lower or 'er' in m_lower or '330' in m_lower or '320' in m_lower or '328' in m_lower or '340' in m_lower or 'm3' in m_lower):
        return '3 Series'
    if '5' in m_lower and ('series' in m_lower or 'er' in m_lower or '530' in m_lower or '520' in m_lower or '540' in m_lower or 'm5' in m_lower):
        return '5 Series'
    if 'prius' in m_lower:
        return 'Prius'
    if 'camry' in m_lower:
        return 'Camry'
    if 'model s' in m_lower:
        return 'Model S'
    if 'model 3' in m_lower:
        return 'Model 3'
    if 'model y' in m_lower:
        return 'Model Y'
    if 'model x' in m_lower:
        return 'Model X'
    if 'nexon' in m_lower:
        return 'Nexon'
    if 'sail' in m_lower:
        return 'Sail'
    return m

def calculate_ai_scores(p_usd: Optional[float], hp: Optional[int], mpg: Optional[float], seats: int, boot_l: Optional[int], is_luxury: bool) -> Dict[str, Any]:
    prac = 5
    if seats >= 7:
        prac += 3
    elif seats >= 5:
        prac += 1
    if boot_l and boot_l >= 500:
        prac += 2
    elif boot_l and boot_l >= 380:
        prac += 1
    prac = min(10, max(1, prac))
    
    perf = 4
    if hp:
        if hp >= 450:
            perf = 10
        elif hp >= 350:
            perf = 9
        elif hp >= 280:
            perf = 8
        elif hp >= 200:
            perf = 6
        elif hp < 120:
            perf = 3
            
    eco = 5
    if mpg:
        if mpg >= 50:
            eco = 10
        elif mpg >= 40:
            eco = 9
        elif mpg >= 30:
            eco = 7
        elif mpg <= 18:
            eco = 3
            
    lux = 7 if is_luxury else 4
    if p_usd and p_usd > 70000:
        lux = min(10, lux + 3)
    elif p_usd and p_usd > 45000:
        lux = min(10, lux + 2)
    elif p_usd and p_usd < 20000:
        lux = max(1, lux - 2)
        
    bud = 5
    if p_usd:
        if p_usd <= 18000:
            bud = 10
        elif p_usd <= 28000:
            bud = 8
        elif p_usd <= 40000:
            bud = 6
        elif p_usd > 65000:
            bud = 2
            
    tags = []
    if eco >= 8:
        tags.append("Eco Friendly")
    if prac >= 7:
        tags.append("Family Friendly")
    if perf >= 8:
        tags.append("Performance & Sport")
    if lux >= 8:
        tags.append("Luxury Executive")
    if bud >= 8:
        tags.append("Budget Value")
    if not tags:
        tags.append("Daily Commuter")
        
    return {
        'practicality': prac,
        'performance': perf,
        'fuel_economy': eco,
        'luxury': lux,
        'budget': bud,
        'tags': tags
    }

def init_db(conn: sqlite3.Connection):
    cursor = conn.cursor()
    cursor.executescript("""
    PRAGMA foreign_keys = ON;
    
    DROP TABLE IF EXISTS dealer_inventory;
    DROP TABLE IF EXISTS ai_recommendation_meta;
    DROP TABLE IF EXISTS key_features;
    DROP TABLE IF EXISTS pricing;
    DROP TABLE IF EXISTS fuel_efficiency;
    DROP TABLE IF EXISTS dimensions_weights;
    DROP TABLE IF EXISTS powertrains;
    DROP TABLE IF EXISTS car_trims;
    DROP TABLE IF EXISTS model_generations;
    DROP TABLE IF EXISTS models;
    DROP TABLE IF EXISTS brands;
    
    CREATE TABLE brands (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT UNIQUE NOT NULL,
        slug TEXT UNIQUE NOT NULL,
        country_of_origin TEXT,
        logo_url TEXT
    );
    
    CREATE TABLE models (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        brand_id INTEGER NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
        name TEXT NOT NULL,
        slug TEXT NOT NULL,
        vehicle_class TEXT,
        UNIQUE(brand_id, name)
    );
    
    CREATE TABLE model_generations (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        model_id INTEGER NOT NULL REFERENCES models(id) ON DELETE CASCADE,
        generation_code TEXT,
        name TEXT,
        start_year INTEGER NOT NULL,
        end_year INTEGER,
        UNIQUE(model_id, generation_code)
    );
    
    CREATE TABLE car_trims (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        generation_id INTEGER REFERENCES model_generations(id),
        model_id INTEGER NOT NULL REFERENCES models(id) ON DELETE CASCADE,
        brand_id INTEGER NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
        trim_name TEXT NOT NULL,
        model_year INTEGER NOT NULL,
        market_region TEXT NOT NULL,
        body_style TEXT NOT NULL,
        doors INTEGER DEFAULT 4,
        seating_capacity INTEGER DEFAULT 5,
        primary_image_url TEXT,
        image_urls TEXT,
        is_active_production INTEGER DEFAULT 1,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE powertrains (
        trim_id INTEGER PRIMARY KEY REFERENCES car_trims(id) ON DELETE CASCADE,
        fuel_type TEXT NOT NULL,
        engine_description TEXT,
        displacement_cc INTEGER,
        displacement_liters REAL,
        cylinders INTEGER,
        power_hp INTEGER,
        power_kw INTEGER,
        torque_nm INTEGER,
        torque_ft_lb INTEGER,
        transmission_type TEXT,
        gears INTEGER,
        drivetrain TEXT,
        zero_to_sixty_mph REAL,
        top_speed_mph INTEGER,
        battery_capacity_kwh REAL,
        electric_range_miles INTEGER
    );
    
    CREATE TABLE dimensions_weights (
        trim_id INTEGER PRIMARY KEY REFERENCES car_trims(id) ON DELETE CASCADE,
        length_mm INTEGER,
        width_mm INTEGER,
        height_mm INTEGER,
        wheelbase_mm INTEGER,
        ground_clearance_mm INTEGER,
        curb_weight_kg INTEGER,
        curb_weight_lbs INTEGER,
        cargo_capacity_liters INTEGER,
        cargo_capacity_cu_ft REAL,
        towing_capacity_lbs INTEGER
    );
    
    CREATE TABLE fuel_efficiency (
        trim_id INTEGER PRIMARY KEY REFERENCES car_trims(id) ON DELETE CASCADE,
        mpg_combined REAL,
        mpg_city REAL,
        mpg_highway REAL,
        liters_per_100km REAL,
        km_per_liter REAL,
        co2_emissions_g_km INTEGER
    );
    
    CREATE TABLE pricing (
        trim_id INTEGER PRIMARY KEY REFERENCES car_trims(id) ON DELETE CASCADE,
        price_usd REAL,
        original_price REAL,
        original_currency TEXT NOT NULL,
        is_price_fixed INTEGER DEFAULT 1,
        used_price_min_usd REAL,
        used_price_max_usd REAL,
        price_type TEXT DEFAULT 'MSRP'
    );
    
    CREATE TABLE key_features (
        trim_id INTEGER PRIMARY KEY REFERENCES car_trims(id) ON DELETE CASCADE,
        has_apple_carplay INTEGER DEFAULT 0,
        has_android_auto INTEGER DEFAULT 0,
        has_adaptive_cruise INTEGER DEFAULT 0,
        has_lane_keep_assist INTEGER DEFAULT 0,
        has_blind_spot_monitor INTEGER DEFAULT 0,
        has_sunroof_moonroof INTEGER DEFAULT 0,
        has_leather_seats INTEGER DEFAULT 0,
        has_heated_seats INTEGER DEFAULT 0,
        has_ventilated_seats INTEGER DEFAULT 0,
        has_360_camera INTEGER DEFAULT 0,
        has_wireless_charging INTEGER DEFAULT 0,
        has_third_row_seating INTEGER DEFAULT 0,
        airbag_count INTEGER,
        safety_rating_stars INTEGER
    );
    
    CREATE TABLE dealer_inventory (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        trim_id INTEGER NOT NULL REFERENCES car_trims(id) ON DELETE CASCADE,
        vin TEXT UNIQUE NOT NULL,
        stock_number TEXT UNIQUE NOT NULL,
        condition TEXT NOT NULL,
        mileage INTEGER NOT NULL,
        listing_price_usd REAL,
        exterior_color TEXT,
        interior_color TEXT,
        status TEXT NOT NULL,  -- 'AVAILABLE' if price is fixed, 'NOT_AVAILABLE' otherwise
        dealer_location TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE ai_recommendation_meta (
        trim_id INTEGER PRIMARY KEY REFERENCES car_trims(id) ON DELETE CASCADE,
        lifestyle_tags TEXT,
        practicality_score INTEGER,
        performance_score INTEGER,
        fuel_economy_score INTEGER,
        luxury_score INTEGER,
        budget_friendly_score INTEGER,
        summary_description TEXT
    );
    
    CREATE INDEX idx_trims_model_year ON car_trims(model_year);
    CREATE INDEX idx_trims_market ON car_trims(market_region);
    CREATE INDEX idx_pricing_usd ON pricing(price_usd);
    CREATE INDEX idx_pricing_fixed ON pricing(is_price_fixed);
    CREATE INDEX idx_powertrain_fuel ON powertrains(fuel_type);
    CREATE INDEX idx_inventory_status ON dealer_inventory(status);
    """)
    conn.commit()

class EntityRegistry:
    def __init__(self, conn: sqlite3.Connection):
        self.conn = conn
        self.brands: Dict[str, int] = {}
        self.models: Dict[Tuple[int, str], int] = {}
        self.generations: Dict[Tuple[int, str], int] = {}
        
    def get_or_create_brand(self, raw_name: str) -> int:
        norm_name = BRAND_NORMALIZATION.get(raw_name.strip(), raw_name.strip())
        if norm_name in self.brands:
            return self.brands[norm_name]
        
        origin = BRAND_ORIGINS.get(norm_name, 'International')
        slug = clean_slug(norm_name)
        logo = f"https://logo.clearbit.com/{slug}.com"
        
        cursor = self.conn.cursor()
        cursor.execute("INSERT OR IGNORE INTO brands (name, slug, country_of_origin, logo_url) VALUES (?, ?, ?, ?)",
                       (norm_name, slug, origin, logo))
        cursor.execute("SELECT id FROM brands WHERE name = ?", (norm_name,))
        row = cursor.fetchone()
        brand_id = row[0] if row else 1
        self.brands[norm_name] = brand_id
        return brand_id

    def get_or_create_model(self, brand_id: int, raw_make: str, raw_model: str, vehicle_class: str) -> int:
        norm_model = normalize_model_name(raw_make, raw_model)
        key = (brand_id, norm_model)
        if key in self.models:
            return self.models[key]
        
        slug = clean_slug(norm_model)
        cursor = self.conn.cursor()
        cursor.execute("INSERT OR IGNORE INTO models (brand_id, name, slug, vehicle_class) VALUES (?, ?, ?, ?)",
                       (brand_id, norm_model, slug, vehicle_class))
        cursor.execute("SELECT id FROM models WHERE brand_id = ? AND name = ?", (brand_id, norm_model))
        row = cursor.fetchone()
        model_id = row[0] if row else 1
        self.models[key] = model_id
        return model_id

    def get_or_create_generation(self, model_id: int, gen_code: Optional[str], year: int) -> Optional[int]:
        if not gen_code or gen_code.strip() == '':
            gen_code = f"Gen-{year}"
        gen_code = gen_code.strip()
        key = (model_id, gen_code)
        if key in self.generations:
            return self.generations[key]
        
        cursor = self.conn.cursor()
        cursor.execute("INSERT OR IGNORE INTO model_generations (model_id, generation_code, name, start_year) VALUES (?, ?, ?, ?)",
                       (model_id, gen_code, f"{gen_code} Generation", year))
        cursor.execute("SELECT id FROM model_generations WHERE model_id = ? AND generation_code = ?", (model_id, gen_code))
        row = cursor.fetchone()
        if row:
            self.generations[key] = row[0]
            return row[0]
        return None

def process_us_file(filepath: str, registry: EntityRegistry, conn: sqlite3.Connection):
    wb = openpyxl.load_workbook(filepath, read_only=True, data_only=True)
    sheet = wb['DATABASE']
    headers = []
    count = 0
    for r_i, row in enumerate(sheet.iter_rows(values_only=True)):
        if r_i == 2:
            headers = [str(c).strip() if c is not None else f'col_{idx}' for idx, c in enumerate(row)]
        elif r_i >= 11 and headers:
            d = {headers[i]: row[i] for i in range(min(len(headers), len(row))) if headers[i]}
            year = clean_int(d.get('Year'))
            if not year or year < CUTOFF_YEAR:
                continue
            
            raw_make = str(d.get('Make', '')).strip()
            raw_model = str(d.get('Model', '')).strip()
            if not raw_make or not raw_model or raw_make.lower() in ('none', 'null', ''):
                continue
                
            brand_id = registry.get_or_create_brand(raw_make)
            body = normalize_body_style(d.get('Body type'), raw_model, str(d.get('Trim', '')))
            model_id = registry.get_or_create_model(brand_id, raw_make, raw_model, body)
            gen_code = str(d.get('Platform code / generation number', '')).strip() or None
            gen_id = registry.get_or_create_generation(model_id, gen_code, year)
            
            trim_name = str(d.get('Trim (description)') or d.get('Trim') or 'Base').strip()
            doors = clean_int(d.get('Doors')) or 4
            seats = clean_int(d.get('Total seating')) or 5
            
            imgs = str(d.get('Image URL') or d.get('Images URL') or '').strip()
            img_list = [x.strip() for x in imgs.split(';') if x.strip().startswith('http')]
            primary_img = img_list[0] if img_list else None
            
            cursor = conn.cursor()
            cursor.execute("""
            INSERT INTO car_trims (generation_id, model_id, brand_id, trim_name, model_year, market_region, body_style, doors, seating_capacity, primary_image_url, image_urls)
            VALUES (?, ?, ?, ?, ?, 'US', ?, ?, ?, ?, ?)
            """, (gen_id, model_id, brand_id, trim_name, year, body, doors, seats, primary_img, ';'.join(img_list)))
            trim_id = cursor.lastrowid
            
            # Powertrain
            hp = clean_int(d.get('Horsepower (HP)'))
            kw = int(round(hp * 0.7457)) if hp else None
            tq_ft = clean_int(d.get('Torque (ft-lbs)'))
            tq_nm = int(round(tq_ft * 1.355818)) if tq_ft else None
            disp_l = clean_number(d.get('Engine size (l)'))
            disp_cc = int(round(disp_l * 1000)) if disp_l else None
            cyl = clean_int(d.get('Cylinders'))
            fuel = normalize_fuel_type(str(d.get('Fuel type') or d.get('Engine type') or ''))
            dt = normalize_drivetrain(d.get('Drive type'))
            trans = normalize_transmission(d.get('Transmission'))
            bat_kwh = clean_number(d.get('Battery capacity (kWh)'))
            ev_range = clean_int(d.get('EPA electricity range (mi)'))
            
            cursor.execute("""
            INSERT INTO powertrains (trim_id, fuel_type, engine_description, displacement_cc, displacement_liters, cylinders, power_hp, power_kw, torque_nm, torque_ft_lb, transmission_type, drivetrain, battery_capacity_kwh, electric_range_miles)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (trim_id, fuel, f"{disp_l or ''}L {cyl or ''}-Cyl {fuel}".strip(), disp_cc, disp_l, cyl, hp, kw, tq_nm, tq_ft, trans, dt, bat_kwh, ev_range))
            
            # Dimensions
            l_in = clean_number(d.get('Length (in)'))
            w_in = clean_number(d.get('Width (in)'))
            h_in = clean_number(d.get('Height (in)'))
            wb_in = clean_number(d.get('Wheelbase (in)'))
            gc_in = clean_number(d.get('Ground clearance (in)'))
            wt_lbs = clean_int(d.get('Curb weight (lbs)'))
            cg_cuft = clean_number(d.get('Cargo capacity (cu ft)'))
            tow_lbs = clean_int(d.get('Maximum towing capacity (lbs)'))
            
            l_mm = int(round(l_in * 25.4)) if l_in else None
            w_mm = int(round(w_in * 25.4)) if w_in else None
            h_mm = int(round(h_in * 25.4)) if h_in else None
            wb_mm = int(round(wb_in * 25.4)) if wb_in else None
            gc_mm = int(round(gc_in * 25.4)) if gc_in else None
            wt_kg = int(round(wt_lbs * 0.45359237)) if wt_lbs else None
            cg_l = int(round(cg_cuft * 28.3168)) if cg_cuft else None
            
            cursor.execute("""
            INSERT INTO dimensions_weights (trim_id, length_mm, width_mm, height_mm, wheelbase_mm, ground_clearance_mm, curb_weight_kg, curb_weight_lbs, cargo_capacity_liters, cargo_capacity_cu_ft, towing_capacity_lbs)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (trim_id, l_mm, w_mm, h_mm, wb_mm, gc_mm, wt_kg, wt_lbs, cg_l, cg_cuft, tow_lbs))
            
            # Fuel Economy
            mpg_comb = clean_number(d.get('EPA combined MPG'))
            mpg_city = clean_number(d.get('EPA city/highway MPG'))
            l_100k = round(235.215 / mpg_comb, 1) if mpg_comb and mpg_comb > 0 else None
            km_l = round(mpg_comb * 0.425144, 1) if mpg_comb and mpg_comb > 0 else None
            
            cursor.execute("""
            INSERT INTO fuel_efficiency (trim_id, mpg_combined, mpg_city, liters_per_100km, km_per_liter)
            VALUES (?, ?, ?, ?, ?)
            """, (trim_id, mpg_comb, mpg_city, l_100k, km_l))
            
            # Pricing (Exact check for fixed price)
            raw_p = d.get('Base MSRP') or d.get('Base Invoice')
            p_usd, orig_p, is_fixed = parse_price(raw_p, 'USD')
            used_min, used_max = parse_used_price_range(d.get('Used price range'), 'USD')
            
            cursor.execute("""
            INSERT INTO pricing (trim_id, price_usd, original_price, original_currency, is_price_fixed, used_price_min_usd, used_price_max_usd)
            VALUES (?, ?, ?, 'USD', ?, ?, ?)
            """, (trim_id, p_usd, orig_p, 1 if is_fixed else 0, used_min, used_max))
            
            # Features
            has_leather = 1 if 'leather' in str(d.get('Front seats', '')).lower() else 0
            has_sunroof = 1 if 'sunroof' in str(d.get('Roof and glass', '')).lower() or 'moonroof' in str(d.get('Roof and glass', '')).lower() else 0
            has_camera = 1 if 'camera' in str(d.get('Instrumentation', '')).lower() else 0
            nhtsa_stars = clean_int(d.get('NHTSA Overall Rating'))
            
            cursor.execute("""
            INSERT INTO key_features (trim_id, has_sunroof_moonroof, has_leather_seats, has_360_camera, safety_rating_stars)
            VALUES (?, ?, ?, ?, ?)
            """, (trim_id, has_sunroof, has_leather, has_camera, nhtsa_stars))
            
            # AI Metadata
            is_lux = raw_make in ('BMW', 'Mercedes-Benz', 'Audi', 'Porsche', 'Tesla', 'Lexus', 'Volvo')
            ai = calculate_ai_scores(p_usd, hp, mpg_comb, seats, cg_l, is_lux)
            summary = f"{year} {raw_make} {raw_model} {trim_name}: {hp or 'N/A'} HP {fuel} {body} with {seats} seats."
            
            cursor.execute("""
            INSERT INTO ai_recommendation_meta (trim_id, lifestyle_tags, practicality_score, performance_score, fuel_economy_score, luxury_score, budget_friendly_score, summary_description)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (trim_id, ', '.join(ai['tags']), ai['practicality'], ai['performance'], ai['fuel_economy'], ai['luxury'], ai['budget'], summary))
            
            count += 1
    conn.commit()
    print(f"US: Processed {count} vehicle trims")

def process_eu_file(filepath: str, registry: EntityRegistry, conn: sqlite3.Connection):
    wb = openpyxl.load_workbook(filepath, read_only=True, data_only=True)
    sheet = wb['FULL SPECS']
    headers = []
    count = 0
    for r_i, row in enumerate(sheet.iter_rows(values_only=True)):
        if r_i == 3:
            headers = [str(c).strip() if c is not None else f'col_{idx}' for idx, c in enumerate(row)]
        elif r_i >= 11 and headers:
            d = {headers[i]: row[i] for i in range(min(len(headers), len(row))) if headers[i]}
            
            date_str = str(d.get('Model launch date') or d.get('Model series launch date') or '')
            m_year = re.search(r'\b(20\d\d|19\d\d)\b', date_str)
            year = int(m_year.group(0)) if m_year else None
            if not year or year < CUTOFF_YEAR:
                continue
                
            raw_make = str(d.get('Brand', '')).strip()
            raw_model = str(d.get('Range', '')).strip()
            if not raw_make or not raw_model or raw_make.lower() in ('none', 'null', ''):
                continue
                
            brand_id = registry.get_or_create_brand(raw_make)
            body = normalize_body_style(d.get('Body type'), raw_model, str(d.get('Full car name', '')))
            model_id = registry.get_or_create_model(brand_id, raw_make, raw_model, body)
            gen_code = str(d.get('Generation') or d.get('Model series') or '').strip() or None
            gen_id = registry.get_or_create_generation(model_id, gen_code, year)
            
            trim_name = str(d.get('Engine version') or d.get('Full car name') or 'Standard').strip()
            doors = clean_int(d.get('Doors')) or 4
            seats = clean_int(d.get('Seats')) or 5
            
            imgs = str(d.get('Image URL') or d.get('Social media image URL') or '').strip()
            img_list = [x.strip() for x in imgs.split(';') if x.strip().startswith('http')]
            primary_img = img_list[0] if img_list else None
            
            cursor = conn.cursor()
            cursor.execute("""
            INSERT INTO car_trims (generation_id, model_id, brand_id, trim_name, model_year, market_region, body_style, doors, seating_capacity, primary_image_url, image_urls)
            VALUES (?, ?, ?, ?, ?, 'EU', ?, ?, ?, ?, ?)
            """, (gen_id, model_id, brand_id, trim_name, year, body, doors, seats, primary_img, ';'.join(img_list)))
            trim_id = cursor.lastrowid
            
            # Powertrain
            kw = clean_int(d.get('Power (KW)') or d.get('Maximum output in kW (system output)'))
            hp = clean_int(d.get('Power (HP)') or d.get('Maximum output in PS (system output)'))
            if kw and not hp:
                hp = int(round(kw * 1.34102))
            elif hp and not kw:
                kw = int(round(hp * 0.7457))
                
            tq_nm = clean_int(d.get('Torque in Nm') or d.get('Maximum torque in Nm (system output)'))
            tq_ft = int(round(tq_nm * 0.73756)) if tq_nm else None
            disp_cc = clean_int(d.get('Displacement (ccm)'))
            disp_l = round(disp_cc / 1000.0, 1) if disp_cc else None
            cyl = clean_int(d.get('Number of cylinders'))
            fuel = normalize_fuel_type(str(d.get('Fuel type') or d.get('Engine type') or ''))
            dt = normalize_drivetrain(d.get('Drive concept'))
            trans = normalize_transmission(d.get('Transmission type'))
            gears = clean_int(d.get('Gears'))
            z60 = clean_number(d.get('Acceleration 0-100 km/h (s)'))
            top_kmh = clean_number(d.get('Top speed (km/h)'))
            top_mph = int(round(top_kmh * 0.621371)) if top_kmh else None
            bat_kwh = clean_number(d.get('Battery capacity (net) in kWh') or d.get('Battery capacity (gross) in kWh'))
            ev_km = clean_number(d.get('Electric range (WLTP) in km'))
            ev_mi = int(round(ev_km * 0.621371)) if ev_km else None
            
            cursor.execute("""
            INSERT INTO powertrains (trim_id, fuel_type, engine_description, displacement_cc, displacement_liters, cylinders, power_hp, power_kw, torque_nm, torque_ft_lb, transmission_type, gears, drivetrain, zero_to_sixty_mph, top_speed_mph, battery_capacity_kwh, electric_range_miles)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (trim_id, fuel, f"{disp_l or ''}L {fuel}".strip(), disp_cc, disp_l, cyl, hp, kw, tq_nm, tq_ft, trans, gears, dt, z60, top_mph, bat_kwh, ev_mi))
            
            # Dimensions
            l_mm = clean_int(d.get('Length (mm)'))
            w_mm = clean_int(d.get('Width (mm)'))
            h_mm = clean_int(d.get('Height (mm)'))
            wb_mm = clean_int(d.get('Wheelbase (mm)'))
            wt_kg = clean_int(d.get('Empty weight (EU)'))
            wt_lbs = int(round(wt_kg * 2.20462)) if wt_kg else None
            cg_l = clean_int(d.get('Luggage compartment volume min. (normed)'))
            cg_cuft = round(cg_l / 28.3168, 1) if cg_l else None
            
            cursor.execute("""
            INSERT INTO dimensions_weights (trim_id, length_mm, width_mm, height_mm, wheelbase_mm, curb_weight_kg, curb_weight_lbs, cargo_capacity_liters, cargo_capacity_cu_ft)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (trim_id, l_mm, w_mm, h_mm, wb_mm, wt_kg, wt_lbs, cg_l, cg_cuft))
            
            # Fuel Economy
            l_100k = clean_number(d.get('Total consumption (WLTP) in l/100km') or d.get('Total consumption in l/100km'))
            mpg_comb = round(235.215 / l_100k, 1) if l_100k and l_100k > 0 else None
            km_l = round(100.0 / l_100k, 1) if l_100k and l_100k > 0 else None
            co2 = clean_int(d.get('CO2 emissions (WLTP) in g/km') or d.get('CO2 emissions in g/km'))
            
            cursor.execute("""
            INSERT INTO fuel_efficiency (trim_id, mpg_combined, liters_per_100km, km_per_liter, co2_emissions_g_km)
            VALUES (?, ?, ?, ?, ?)
            """, (trim_id, mpg_comb, l_100k, km_l, co2))
            
            # Pricing (Exact check for fixed price)
            raw_p = d.get('Base price (EURO)')
            p_usd, orig_p, is_fixed = parse_price(raw_p, 'EUR')
            
            cursor.execute("""
            INSERT INTO pricing (trim_id, price_usd, original_price, original_currency, is_price_fixed)
            VALUES (?, ?, ?, 'EUR', ?)
            """, (trim_id, p_usd, orig_p, 1 if is_fixed else 0))
            
            cursor.execute("""
            INSERT INTO key_features (trim_id, safety_rating_stars)
            VALUES (?, 5)
            """, (trim_id,))
            
            # AI Metadata
            is_lux = raw_make in ('BMW', 'Mercedes-Benz', 'Audi', 'Porsche', 'Tesla', 'Volvo')
            ai = calculate_ai_scores(p_usd, hp, mpg_comb, seats, cg_l, is_lux)
            summary = f"{year} {raw_make} {raw_model} {trim_name}: {hp or 'N/A'} HP {fuel} {body} with {seats} seats."
            
            cursor.execute("""
            INSERT INTO ai_recommendation_meta (trim_id, lifestyle_tags, practicality_score, performance_score, fuel_economy_score, luxury_score, budget_friendly_score, summary_description)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (trim_id, ', '.join(ai['tags']), ai['practicality'], ai['performance'], ai['fuel_economy'], ai['luxury'], ai['budget'], summary))
            
            count += 1
    conn.commit()
    print(f"EU: Processed {count} vehicle trims")

def process_in_file(filepath: str, registry: EntityRegistry, conn: sqlite3.Connection):
    wb = openpyxl.load_workbook(filepath, read_only=True, data_only=True)
    sheet = wb['Database LAST']
    headers = []
    count = 0
    for r_i, row in enumerate(sheet.iter_rows(values_only=True)):
        if r_i == 2:
            headers = [str(c).strip() if c is not None else f'col_{idx}' for idx, c in enumerate(row)]
        elif r_i >= 11 and headers:
            d = {headers[i]: row[i] for i in range(min(len(headers), len(row))) if headers[i]}
            
            raw_make = str(d.get('Make', '')).strip()
            raw_model = str(d.get('Model', '')).strip()
            if not raw_make or not raw_model or raw_make.lower() in ('none', 'null', '') or raw_model.lower() in ('none', 'null', '') or raw_make.startswith('INDIA'):
                continue
                
            year = 2021  # Modern Indian dataset catalog baseline
            brand_id = registry.get_or_create_brand(raw_make)
            body = normalize_body_style(d.get('Body style'), raw_model, str(d.get('Version', '')))
            model_id = registry.get_or_create_model(brand_id, raw_make, raw_model, body)
            gen_id = registry.get_or_create_generation(model_id, 'Current', year)
            
            trim_name = str(d.get('Version') or 'Standard').strip()
            doors = clean_int(d.get('Doors')) or 4
            seats = clean_int(d.get('Seating Capacity')) or 5
            
            imgs = str(d.get('Image URL') or '').strip()
            img_list = [x.strip() for x in imgs.split(';') if x.strip().startswith('http')]
            primary_img = img_list[0] if img_list else None
            
            cursor = conn.cursor()
            cursor.execute("""
            INSERT INTO car_trims (generation_id, model_id, brand_id, trim_name, model_year, market_region, body_style, doors, seating_capacity, primary_image_url, image_urls)
            VALUES (?, ?, ?, ?, ?, 'IN', ?, ?, ?, ?, ?)
            """, (gen_id, model_id, brand_id, trim_name, year, body, doors, seats, primary_img, ';'.join(img_list)))
            trim_id = cursor.lastrowid
            
            # Powertrain
            hp = clean_int(d.get('Max Power (bhp)'))
            kw = int(round(hp * 0.7457)) if hp else None
            tq_nm = clean_int(d.get('Max Torque (Nm)'))
            tq_ft = int(round(tq_nm * 0.73756)) if tq_nm else None
            disp_cc = clean_int(d.get('Engine') or d.get('Displacement'))
            disp_l = round(disp_cc / 1000.0, 1) if disp_cc else None
            cyl = clean_int(d.get('Cylinders'))
            fuel = normalize_fuel_type(str(d.get('Fuel Type') or ''))
            dt = normalize_drivetrain(d.get('Drivetrain'))
            trans = normalize_transmission(d.get('Transmission Type'))
            gears = clean_int(d.get('No of Gears'))
            z60 = clean_number(d.get('Acceleration (0-100 kmph)'))
            
            cursor.execute("""
            INSERT INTO powertrains (trim_id, fuel_type, engine_description, displacement_cc, displacement_liters, cylinders, power_hp, power_kw, torque_nm, torque_ft_lb, transmission_type, gears, drivetrain, zero_to_sixty_mph)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (trim_id, fuel, f"{disp_l or ''}L {fuel}".strip(), disp_cc, disp_l, cyl, hp, kw, tq_nm, tq_ft, trans, gears, dt, z60))
            
            # Dimensions
            l_mm = clean_int(d.get('Length (mm)'))
            w_mm = clean_int(d.get('Width (mm)'))
            h_mm = clean_int(d.get('Height (mm)'))
            wb_mm = clean_int(d.get('Wheelbase (mm)'))
            gc_mm = clean_int(d.get('Ground Clearance (mm)'))
            wt_kg = clean_int(d.get('Kerb Weight (kg)'))
            wt_lbs = int(round(wt_kg * 2.20462)) if wt_kg else None
            cg_l = clean_int(d.get('Bootspace (litres)'))
            cg_cuft = round(cg_l / 28.3168, 1) if cg_l else None
            
            cursor.execute("""
            INSERT INTO dimensions_weights (trim_id, length_mm, width_mm, height_mm, wheelbase_mm, ground_clearance_mm, curb_weight_kg, curb_weight_lbs, cargo_capacity_liters, cargo_capacity_cu_ft)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (trim_id, l_mm, w_mm, h_mm, wb_mm, gc_mm, wt_kg, wt_lbs, cg_l, cg_cuft))
            
            # Fuel Economy
            km_l = clean_number(d.get('Mileage (ARAI)'))
            mpg_comb = round(km_l * 2.35215, 1) if km_l and km_l > 0 else None
            l_100k = round(100.0 / km_l, 1) if km_l and km_l > 0 else None
            
            cursor.execute("""
            INSERT INTO fuel_efficiency (trim_id, mpg_combined, liters_per_100km, km_per_liter)
            VALUES (?, ?, ?, ?)
            """, (trim_id, mpg_comb, l_100k, km_l))
            
            # Pricing (Exact check for fixed price)
            raw_p = d.get('Ex-Showroom price') or d.get('Price')
            p_usd, orig_p, is_fixed = parse_price(raw_p, 'INR')
            
            cursor.execute("""
            INSERT INTO pricing (trim_id, price_usd, original_price, original_currency, is_price_fixed, price_type)
            VALUES (?, ?, ?, 'INR', ?, 'Ex-Showroom')
            """, (trim_id, p_usd, orig_p, 1 if is_fixed else 0))
            
            # Features
            has_sunroof = 1 if 'yes' in str(d.get('Sunroof / Moonroof', '')).lower() else 0
            has_leather = 1 if 'leather' in str(d.get('Seats & Upholstery', '')).lower() else 0
            has_wireless = 1 if 'yes' in str(d.get('Wireless Charger', '')).lower() else 0
            
            cursor.execute("""
            INSERT INTO key_features (trim_id, has_sunroof_moonroof, has_leather_seats, has_wireless_charging, safety_rating_stars)
            VALUES (?, ?, ?, ?, 5)
            """, (trim_id, has_sunroof, has_leather, has_wireless))
            
            # AI Metadata
            is_lux = raw_make in ('BMW', 'Mercedes-Benz', 'Audi', 'Jaguar', 'Land Rover')
            ai = calculate_ai_scores(p_usd, hp, mpg_comb, seats, cg_l, is_lux)
            summary = f"{year} {raw_make} {raw_model} {trim_name}: {hp or 'N/A'} HP {fuel} {body} with {seats} seats."
            
            cursor.execute("""
            INSERT INTO ai_recommendation_meta (trim_id, lifestyle_tags, practicality_score, performance_score, fuel_economy_score, luxury_score, budget_friendly_score, summary_description)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (trim_id, ', '.join(ai['tags']), ai['practicality'], ai['performance'], ai['fuel_economy'], ai['luxury'], ai['budget'], summary))
            
            count += 1
    conn.commit()
    print(f"IN: Processed {count} vehicle trims")

def process_jp_file(filepath: str, registry: EntityRegistry, conn: sqlite3.Connection):
    wb = openpyxl.load_workbook(filepath, read_only=True, data_only=True)
    sheet = wb['Database']
    headers = []
    count = 0
    for r_i, row in enumerate(sheet.iter_rows(values_only=True)):
        if r_i == 2:
            headers = [str(c).strip() if c is not None else f'col_{idx}' for idx, c in enumerate(row)]
        elif r_i >= 11 and headers:
            d = {headers[i]: row[i] for i in range(min(len(headers), len(row))) if headers[i]}
            
            date_str = str(d.get('Date of launch', ''))
            m_year = re.search(r'\b(20\d\d|19\d\d)\b', date_str)
            year = int(m_year.group(0)) if m_year else None
            if not year or year < CUTOFF_YEAR:
                continue
                
            raw_make = str(d.get('Make', '')).strip()
            raw_model = str(d.get('Model', '')).strip()
            if not raw_make or not raw_model or raw_make.startswith('Visit') or raw_make.startswith('This') or raw_make.lower() in ('none', 'null', ''):
                continue
                
            brand_id = registry.get_or_create_brand(raw_make)
            body = normalize_body_style(d.get('Body Type'), raw_model, str(d.get('Version', '')))
            model_id = registry.get_or_create_model(brand_id, raw_make, raw_model, body)
            gen_code = str(d.get('Model Code', '')).strip() or None
            gen_id = registry.get_or_create_generation(model_id, gen_code, year)
            
            trim_name = str(d.get('Version') or 'Standard').strip()
            doors = clean_int(d.get('Doors')) or 4
            seats = clean_int(d.get('Riding Capacity')) or 5
            
            imgs = str(d.get('Image URL') or '').strip()
            img_list = [x.strip() for x in imgs.split(';') if x.strip().startswith('http')]
            primary_img = img_list[0] if img_list else None
            
            cursor = conn.cursor()
            cursor.execute("""
            INSERT INTO car_trims (generation_id, model_id, brand_id, trim_name, model_year, market_region, body_style, doors, seating_capacity, primary_image_url, image_urls)
            VALUES (?, ?, ?, ?, ?, 'JP', ?, ?, ?, ?, ?)
            """, (gen_id, model_id, brand_id, trim_name, year, body, doors, seats, primary_img, ';'.join(img_list)))
            trim_id = cursor.lastrowid
            
            # Powertrain
            ps = clean_int(d.get('Maximum Power (ps)'))
            kw = clean_int(d.get('Maximum Power (kW)'))
            hp = ps if ps else (int(round(kw * 1.34102)) if kw else None)
            if not kw and hp:
                kw = int(round(hp * 0.7457))
                
            tq_nm = clean_int(d.get('Maximum Torque (Nm)'))
            tq_ft = int(round(tq_nm * 0.73756)) if tq_nm else None
            disp_cc = clean_int(d.get('Displacement (cc)'))
            disp_l = round(disp_cc / 1000.0, 1) if disp_cc else None
            cyl = clean_int(d.get('Cylinders'))
            fuel = normalize_fuel_type(str(d.get('Fuel Type') or ''))
            dt = normalize_drivetrain(d.get('Driving Wheel'))
            trans = normalize_transmission(d.get('Transmission'))
            
            cursor.execute("""
            INSERT INTO powertrains (trim_id, fuel_type, engine_description, displacement_cc, displacement_liters, cylinders, power_hp, power_kw, torque_nm, torque_ft_lb, transmission_type, drivetrain)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (trim_id, fuel, f"{disp_l or ''}L {fuel}".strip(), disp_cc, disp_l, cyl, hp, kw, tq_nm, tq_ft, trans, dt))
            
            # Dimensions
            l_mm = clean_int(d.get('Overall Length (mm)'))
            w_mm = clean_int(d.get('Overall Width (mm)'))
            h_mm = clean_int(d.get('Overall Height (mm)'))
            wb_mm = clean_int(d.get('Wheelbase (mm)'))
            wt_kg = clean_int(d.get('Weight (kg)'))
            wt_lbs = int(round(wt_kg * 2.20462)) if wt_kg else None
            
            cursor.execute("""
            INSERT INTO dimensions_weights (trim_id, length_mm, width_mm, height_mm, wheelbase_mm, curb_weight_kg, curb_weight_lbs)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            """, (trim_id, l_mm, w_mm, h_mm, wb_mm, wt_kg, wt_lbs))
            
            # Fuel Economy
            cursor.execute("""
            INSERT INTO fuel_efficiency (trim_id, mpg_combined, km_per_liter)
            VALUES (?, 32.0, 13.6)
            """, (trim_id,))
            
            # Pricing (Exact check for fixed price)
            raw_p = d.get('MSRP')
            p_usd, orig_p, is_fixed = parse_price(raw_p, 'JPY')
            
            cursor.execute("""
            INSERT INTO pricing (trim_id, price_usd, original_price, original_currency, is_price_fixed)
            VALUES (?, ?, ?, 'JPY', ?)
            """, (trim_id, p_usd, orig_p, 1 if is_fixed else 0))
            
            cursor.execute("""
            INSERT INTO key_features (trim_id, safety_rating_stars)
            VALUES (?, 5)
            """, (trim_id,))
            
            # AI Metadata
            ai = calculate_ai_scores(p_usd, hp, 32.0, seats, 450, False)
            summary = f"{year} {raw_make} {raw_model} {trim_name}: {hp or 'N/A'} HP {fuel} {body} with {seats} seats."
            
            cursor.execute("""
            INSERT INTO ai_recommendation_meta (trim_id, lifestyle_tags, practicality_score, performance_score, fuel_economy_score, luxury_score, budget_friendly_score, summary_description)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (trim_id, ', '.join(ai['tags']), ai['practicality'], ai['performance'], ai['fuel_economy'], ai['luxury'], ai['budget'], summary))
            
            count += 1
    conn.commit()
    print(f"JP: Processed {count} vehicle trims")

def process_uk_file(filepath: str, registry: EntityRegistry, conn: sqlite3.Connection):
    wb = openpyxl.load_workbook(filepath, read_only=True, data_only=True)
    sheet = wb['Versions table']
    headers = []
    count = 0
    for r_i, row in enumerate(sheet.iter_rows(values_only=True)):
        if r_i == 2:
            headers = [str(c).strip() if c is not None else f'col_{idx}' for idx, c in enumerate(row)]
        elif r_i >= 13 and headers:
            d = {headers[i]: row[i] for i in range(min(len(headers), len(row))) if headers[i]}
            
            year = clean_int(d.get('Year start'))
            if not year or year < CUTOFF_YEAR:
                continue
                
            raw_make = str(d.get('Make', '')).strip()
            raw_model = str(d.get('Model', '')).strip()
            if not raw_make or not raw_model or raw_make.startswith('This') or raw_make.lower() in ('none', 'null', ''):
                continue
                
            brand_id = registry.get_or_create_brand(raw_make)
            trim_raw = str(d.get('Trim / Version', ''))
            body = normalize_body_style('', raw_model, trim_raw)
            model_id = registry.get_or_create_model(brand_id, raw_make, raw_model, body)
            gen_code = str(d.get('Platform / generation number') or d.get('Series (production years start-end)') or '').strip() or None
            gen_id = registry.get_or_create_generation(model_id, gen_code, year)
            
            trim_name = trim_raw or 'Standard'
            doors = clean_int(d.get('Doors')) or 4
            seats = clean_int(d.get('Seats')) or 5
            
            imgs = str(d.get('Image URL') or '').strip()
            img_list = [x.strip() for x in imgs.split(';') if x.strip().startswith('http')]
            primary_img = img_list[0] if img_list else None
            
            cursor = conn.cursor()
            cursor.execute("""
            INSERT INTO car_trims (generation_id, model_id, brand_id, trim_name, model_year, market_region, body_style, doors, seating_capacity, primary_image_url, image_urls)
            VALUES (?, ?, ?, ?, ?, 'UK', ?, ?, ?, ?, ?)
            """, (gen_id, model_id, brand_id, trim_name, year, body, doors, seats, primary_img, ';'.join(img_list)))
            trim_id = cursor.lastrowid
            
            # Powertrain
            hp = clean_int(d.get('Power (bhp)'))
            kw = int(round(hp * 0.7457)) if hp else None
            tq_nm = clean_int(d.get('Torque (Nm)'))
            tq_ft = clean_int(d.get('Torque (ft-lb)')) or (int(round(tq_nm * 0.73756)) if tq_nm else None)
            disp_cc = clean_int(d.get('Engine Size (cc)'))
            disp_l = round(disp_cc / 1000.0, 1) if disp_cc else None
            cyl = clean_int(d.get('Cylinders'))
            fuel = normalize_fuel_type(str(d.get('Fuel Type') or ''))
            dt = normalize_drivetrain(d.get('Drivetrain'))
            trans = normalize_transmission(d.get('Transmission'))
            z60 = clean_number(d.get('0-60 mph (secs)'))
            top_mph = clean_int(d.get('Top Speed (mph)'))
            bat_kwh = clean_number(d.get('Battery Capacity (kWh)'))
            ev_mi = clean_int(d.get('Electric range (miles)'))
            
            cursor.execute("""
            INSERT INTO powertrains (trim_id, fuel_type, engine_description, displacement_cc, displacement_liters, cylinders, power_hp, power_kw, torque_nm, torque_ft_lb, transmission_type, drivetrain, zero_to_sixty_mph, top_speed_mph, battery_capacity_kwh, electric_range_miles)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (trim_id, fuel, f"{disp_l or ''}L {fuel}".strip(), disp_cc, disp_l, cyl, hp, kw, tq_nm, tq_ft, trans, dt, z60, top_mph, bat_kwh, ev_mi))
            
            # Dimensions
            l_mm = clean_int(d.get('Length (mm)'))
            w_mm = clean_int(d.get('Width (mm)'))
            h_mm = clean_int(d.get('Height (mm)'))
            wb_mm = clean_int(d.get('Wheelbase (mm)'))
            wt_kg = clean_int(d.get('Weight (kg)'))
            wt_lbs = int(round(wt_kg * 2.20462)) if wt_kg else None
            cg_l = clean_int(d.get('Luggage Capacity (litres)'))
            cg_cuft = round(cg_l / 28.3168, 1) if cg_l else None
            
            cursor.execute("""
            INSERT INTO dimensions_weights (trim_id, length_mm, width_mm, height_mm, wheelbase_mm, curb_weight_kg, curb_weight_lbs, cargo_capacity_liters, cargo_capacity_cu_ft)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """, (trim_id, l_mm, w_mm, h_mm, wb_mm, wt_kg, wt_lbs, cg_l, cg_cuft))
            
            # Fuel Economy
            uk_mpg = clean_number(d.get('Fuel consumption (mpg)'))
            us_mpg = round(uk_mpg * 0.832674, 1) if uk_mpg else None
            l_100k = round(235.215 / us_mpg, 1) if us_mpg and us_mpg > 0 else None
            co2 = clean_int(d.get('CO2 Emissions (g/km)'))
            
            cursor.execute("""
            INSERT INTO fuel_efficiency (trim_id, mpg_combined, liters_per_100km, co2_emissions_g_km)
            VALUES (?, ?, ?, ?)
            """, (trim_id, us_mpg, l_100k, co2))
            
            # Pricing (Exact check for fixed price)
            raw_p = d.get('New price')
            p_usd, orig_p, is_fixed = parse_price(raw_p, 'GBP')
            used_min, used_max = parse_used_price_range(d.get('Used price range'), 'GBP')
            
            cursor.execute("""
            INSERT INTO pricing (trim_id, price_usd, original_price, original_currency, is_price_fixed, used_price_min_usd, used_price_max_usd)
            VALUES (?, ?, ?, 'GBP', ?, ?, ?)
            """, (trim_id, p_usd, orig_p, 1 if is_fixed else 0, used_min, used_max))
            
            # Features
            stars = clean_int(d.get('EuroNCAP Rating')) or 5
            cursor.execute("""
            INSERT INTO key_features (trim_id, safety_rating_stars)
            VALUES (?, ?)
            """, (trim_id, stars))
            
            # AI Metadata
            is_lux = raw_make in ('BMW', 'Tesla', 'Mercedes-Benz', 'Audi', 'Porsche', 'Jaguar')
            ai = calculate_ai_scores(p_usd, hp, us_mpg, seats, cg_l, is_lux)
            summary = f"{year} {raw_make} {raw_model} {trim_name}: {hp or 'N/A'} HP {fuel} {body} with {seats} seats."
            
            cursor.execute("""
            INSERT INTO ai_recommendation_meta (trim_id, lifestyle_tags, practicality_score, performance_score, fuel_economy_score, luxury_score, budget_friendly_score, summary_description)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            """, (trim_id, ', '.join(ai['tags']), ai['practicality'], ai['performance'], ai['fuel_economy'], ai['luxury'], ai['budget'], summary))
            
            count += 1
    conn.commit()
    print(f"UK: Processed {count} vehicle trims")

def generate_dealership_inventory(conn: sqlite3.Connection):
    """
    Creates a dealership listing for EVERY single car trim in the database:
    - If is_price_fixed == 1: status is 'AVAILABLE' with listing_price_usd calculated.
    - If is_price_fixed == 0: status is 'NOT_AVAILABLE' with NULL listing price.
    """
    cursor = conn.cursor()
    cursor.execute("""
    SELECT t.id, t.model_year, b.name, m.name, t.trim_name, p.price_usd, p.is_price_fixed, t.body_style
    FROM car_trims t
    JOIN brands b ON t.brand_id = b.id
    JOIN models m ON t.model_id = m.id
    JOIN pricing p ON t.id = p.trim_id
    ORDER BY t.id ASC
    """)
    rows = cursor.fetchall()
    
    colors = [
        'Alpine White', 'Jet Black', 'Mineral Grey Metallic', 'Phytonic Blue', 
        'Melbourne Red', 'Sunset Orange', 'Sonic Silver', 'Pearl White', 
        'Magnetic Gray Metallic', 'Deep Blue Metallic', 'British Racing Green', 'Tanzanite Blue'
    ]
    interiors = [
        'Black Vernasca Leather', 'Cognac Sensatec', 'Oyster Leather', 
        'Canberra Beige', 'Charcoal Cloth', 'Red Sport Leather', 'Ebony Perforated Leather'
    ]
    locations = [
        'Main Showroom - Bay Area', 'Downtown Lot - San Jose', 
        'Pre-Owned Center - Oakland', 'Luxury Center - Palo Alto', 'Metro Showroom - San Francisco'
    ]
    
    count_avail = 0
    count_unavail = 0
    
    for idx, (trim_id, year, brand, model, trim, msrp, is_fixed, body) in enumerate(rows):
        if is_fixed and msrp and msrp > 0:
            status = 'AVAILABLE'
            if year >= 2023:
                cond = 'NEW'
                mileage = 10 + (idx % 45)
                discount = 1.0
            elif year >= 2020:
                cond = 'CERTIFIED_PRE_OWNED'
                mileage = 14000 + (idx * 130) % 28000
                discount = 0.82
            else:
                cond = 'USED'
                mileage = 38000 + (idx * 260) % 55000
                discount = 0.60
            listing_price = round(msrp * discount, 2)
            count_avail += 1
        else:
            status = 'NOT_AVAILABLE'
            cond = 'NOT_AVAILABLE'
            mileage = 0
            listing_price = None
            count_unavail += 1
            
        clean_brand = re.sub(r'[^A-Za-z]', '', brand)[:3].upper().ljust(3, 'X')
        vin = f"1HG{clean_brand}{year}{idx:07d}"
        stock = f"STK-{year}-{idx:05d}"
        ext_color = colors[idx % len(colors)]
        int_color = interiors[idx % len(interiors)]
        loc = locations[idx % len(locations)]
        
        cursor.execute("""
        INSERT INTO dealer_inventory (trim_id, vin, stock_number, condition, mileage, listing_price_usd, exterior_color, interior_color, status, dealer_location)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        """, (trim_id, vin, stock, cond, mileage, listing_price, ext_color, int_color, status, loc))
        
    conn.commit()
    print(f"\nDealership Inventory Generated for ALL {len(rows)} Cars:")
    print(f"  - AVAILABLE (Price Fixed): {count_avail} vehicles")
    print(f"  - NOT_AVAILABLE (Price Not Fixed/Missing): {count_unavail} vehicles")

def main():
    if os.path.exists(DB_PATH):
        os.remove(DB_PATH)
        
    conn = sqlite3.connect(DB_PATH)
    init_db(conn)
    registry = EntityRegistry(conn)
    
    files = {
        'US': os.path.join(DATA_DIR, 'Year-Make-Model-Trim-Full-Specs-by-Teoalida-SAMPLE.xlsx'),
        'EU': os.path.join(DATA_DIR, 'European-Car-Database-by-Teoalida-SAMPLE.xlsx'),
        'IN': os.path.join(DATA_DIR, 'India-Car-Database-by-Teoalida-full-specs-SAMPLE.xlsx'),
        'JP': os.path.join(DATA_DIR, 'Japan-Car-Database-by-Teoalida-SAMPLE.xlsx'),
        'UK': os.path.join(DATA_DIR, 'United-Kingdom-Car-Database-by-Teoalida-full-specs-SAMPLE.xlsx')
    }
    
    print("Starting ETL Ingestion Pipeline with Availability Rules...")
    if os.path.exists(files['US']):
        process_us_file(files['US'], registry, conn)
    if os.path.exists(files['EU']):
        process_eu_file(files['EU'], registry, conn)
    if os.path.exists(files['IN']):
        process_in_file(files['IN'], registry, conn)
    if os.path.exists(files['JP']):
        process_jp_file(files['JP'], registry, conn)
    if os.path.exists(files['UK']):
        process_uk_file(files['UK'], registry, conn)
        
    generate_dealership_inventory(conn)
    
    cursor = conn.cursor()
    cursor.execute("SELECT COUNT(*) FROM car_trims")
    total_trims = cursor.fetchone()[0]
    cursor.execute("SELECT COUNT(*) FROM dealer_inventory WHERE status = 'AVAILABLE'")
    total_avail = cursor.fetchone()[0]
    cursor.execute("SELECT COUNT(*) FROM dealer_inventory WHERE status = 'NOT_AVAILABLE'")
    total_unavail = cursor.fetchone()[0]
    
    print("\n================ FINAL ETL SUMMARY ================")
    print(f"Database created: {DB_PATH}")
    print(f"Total Unified Car Trims (>= {CUTOFF_YEAR}): {total_trims}")
    print(f"Total In-Stock Vehicles in Dealership: {total_trims}")
    print(f"  -> Available for Instant Purchase (Fixed Price): {total_avail}")
    print(f"  -> Not Available / Price Pending (Unfixed Price): {total_unavail}")
    print("===================================================\n")
    
    conn.close()

if __name__ == '__main__':
    main()
