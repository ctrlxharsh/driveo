export interface Brand {
  id: number;
  name: string;
  slug: string;
  country_of_origin: string;
  logo_url: string;
  total_cars?: number;
  available_cars?: number;
}

export interface Model {
  id: number;
  brand_id: number;
  name: string;
  slug: string;
  vehicle_class: string;
  brand_name?: string;
}

export interface CarTrim {
  id: number;
  trim_id: number;
  generation_id?: number;
  model_id: number;
  brand_id: number;
  brand: string;
  brand_country?: string;
  brand_logo_url?: string;
  model: string;
  trim_name: string;
  model_year: number;
  market_region: string;
  body_style: string;
  doors: number;
  seating_capacity: number;
  primary_image_url: string;
  image_urls?: string;
  is_active_production?: number;
  
  // Powertrain
  fuel_type: string;
  engine_description?: string;
  power_hp: number;
  power_kw?: number;
  torque_nm?: number;
  torque_ft_lb?: number;
  transmission_type?: string;
  drivetrain?: string;
  zero_to_sixty_mph?: number;
  top_speed_mph?: number;
  battery_capacity_kwh?: number;
  electric_range_miles?: number;

  // Dimensions & Weight
  length_mm?: number;
  width_mm?: number;
  height_mm?: number;
  wheelbase_mm?: number;
  curb_weight_kg?: number;
  curb_weight_lbs?: number;
  cargo_capacity_liters?: number;
  cargo_capacity_cu_ft?: number;

  // Fuel Efficiency
  mpg_combined?: number;
  mpg_city?: number;
  mpg_highway?: number;
  liters_per_100km?: number;

  // Pricing
  price_usd: number;
  original_price?: number;
  original_currency?: string;
  is_price_fixed?: number;
  price_type?: string;

  // Features
  has_apple_carplay?: number;
  has_android_auto?: number;
  has_adaptive_cruise?: number;
  has_lane_keep_assist?: number;
  has_blind_spot_monitor?: number;
  has_sunroof_moonroof?: number;
  has_leather_seats?: number;
  has_heated_seats?: number;
  has_ventilated_seats?: number;
  has_360_camera?: number;
  has_wireless_charging?: number;
  safety_rating_stars?: number;

  // Inventory & Stock
  inventory_id: number;
  vin: string;
  stock_number: string;
  condition: 'NEW' | 'CERTIFIED_PRE_OWNED' | 'USED';
  mileage: number;
  listing_price_usd: number;
  is_rentable?: number;
  rental_daily_rate_usd?: number;
  security_deposit_usd?: number;
  exterior_color?: string;
  interior_color?: string;
  status: 'AVAILABLE' | 'RESERVED' | 'SOLD';
  dealer_location?: string;

  // AI Persona
  lifestyle_tags?: string;
  practicality_score?: number;
  performance_score?: number;
  fuel_economy_score?: number;
  luxury_score?: number;
  budget_friendly_score?: number;
  summary_description?: string;
}

export interface FilterParams {
  category?: string;
  brand?: string;
  model?: string;
  bodyStyle?: string;
  fuelType?: string;
  minPrice?: number;
  maxPrice?: number;
  minYear?: number;
  maxYear?: number;
  minHp?: number;
  drivetrain?: string;
  transmission?: string;
  condition?: string;
  status?: string;
  mode?: 'all' | 'buy' | 'rent';
  maxDailyRate?: number;
  search?: string;
  persona?: string;
  sortBy?: 'price_asc' | 'price_desc' | 'year_desc' | 'hp_desc' | 'mpg_desc' | 'rental_rate_asc' | 'rental_rate_desc';
  page?: number;
  limit?: number;
}

export interface UserPurchase {
  id: number;
  user_id: string;
  inventory_id: number;
  trim_id: number;
  purchase_price_usd: number;
  purchase_date: string;
  status: string;
  payment_method: string;
  notes?: string;
  car: CarTrim;
}

export interface CarRental {
  id: number;
  rental_code: string;
  user_id: string;
  inventory_id: number;
  start_date: string;
  end_date: string;
  total_days: number;
  daily_rate_usd: number;
  rental_total_usd: number;
  security_deposit_usd: number;
  insurance_addon_usd: number;
  total_paid_usd: number;
  status: 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  deposit_status: 'HELD' | 'REFUNDED' | 'FORFEITED';
  payment_method: string;
  transaction_id?: string;
  created_at: string;
  car: CarTrim;
}

export interface RentalDetails {
  startDate: string;
  endDate: string;
  totalDays: number;
  dailyRateUsd: number;
  rentalTotalUsd: number;
  securityDepositUsd: number;
  insuranceAddonUsd: number;
  serviceFeeUsd: number;
}

export interface DealerMetrics {
  totalInventoryCount: number;
  availableCount: number;
  soldCount: number;
  rentedCount?: number;
  totalFleetValueUsd: number;
  totalRevenueUsd: number;
  totalRentalRevenueUsd?: number;
  heldDepositsUsd?: number;
  recentSales: UserPurchase[];
  recentRentals?: CarRental[];
  brandBreakdown: { brand: string; count: number; value: number }[];
}

export interface UserSession {
  id: string;
  name: string;
  email: string;
  role: 'dealer' | 'user';
  image?: string;
  title?: string;
}
