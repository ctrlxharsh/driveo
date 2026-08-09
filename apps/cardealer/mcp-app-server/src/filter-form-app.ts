import { searchCars, FilterParams } from './db';

export const filterFormToolDef = {
  name: 'dealership_filter_form',
  description: 'Opens the dynamic vehicle filter widget. Allows pre-filling user requirements (brand, purchase vs rental mode, min/max budget, body style, fuel type, seating, features, technical specs) extracted from conversation.',
  inputSchema: {
    type: 'object',
    properties: {
      preset_brand: { type: 'string', description: 'Optional brand filter (e.g. BMW, Tesla, Ford, Toyota, Chevrolet, Tata)' },
      preset_transaction_type: { type: 'string', enum: ['BUY', 'RENT'], description: 'Optional transaction mode: BUY for outright purchase, RENT for daily rental' },
      transaction_type: { type: 'string', enum: ['BUY', 'RENT'], description: 'Transaction mode: BUY for purchase, RENT for daily rental' },
      preset_min_price: { type: 'number', description: 'Optional minimum price in USD (purchase total or rental daily rate depending on mode)' },
      preset_max_price: { type: 'number', description: 'Optional maximum price in USD (purchase total or rental daily rate depending on mode)' },
      min_price: { type: 'number', description: 'Optional minimum price in USD' },
      max_price: { type: 'number', description: 'Optional maximum price in USD' },
      preset_body_style: { type: 'string', description: 'Optional body category (SUV, Sedan, Coupe, Hatchback)' },
      preset_fuel_type: { type: 'string', description: 'Optional fuel/energy type (Gasoline, Electric, Hybrid)' },
      preset_seating: { type: 'string', description: 'Optional min seating capacity (All, 2, 5, 7)' },
      preset_min_hp: { type: 'number', description: 'Optional minimum horsepower HP' },
      preset_min_torque: { type: 'number', description: 'Optional minimum torque Nm' },
      preset_drivetrain: { type: 'string', description: 'Optional drivetrain (AWD, RWD, FWD)' },
      preset_min_cargo: { type: 'number', description: 'Optional minimum cargo capacity in Liters' },
      preset_min_towing: { type: 'number', description: 'Optional minimum towing capacity in lbs' },
      preset_max_zero_to_sixty: { type: 'number', description: 'Optional max 0-60 mph acceleration in seconds' },
      preset_has_apple_carplay: { type: 'boolean', description: 'Optional Apple CarPlay filter' },
      preset_has_sunroof: { type: 'boolean', description: 'Optional Sunroof filter' },
      preset_has_heated_seats: { type: 'boolean', description: 'Optional Heated Seats filter' },
      preset_has_360_camera: { type: 'boolean', description: 'Optional 360 Camera filter' },
      preset_show_tech: { type: 'boolean', description: 'Set true if technical specs section should be expanded by default' }
    }
  }
};

export function handleFilterFormExecution(args: any) {
  const transactionType = args.preset_transaction_type || args.transaction_type || 'BUY';

  const filterParams: FilterParams = {
    brand: args.preset_brand || args.brand || 'All',
    transaction_type: transactionType,
    min_price: args.preset_min_price !== undefined ? args.preset_min_price : (args.min_price !== undefined ? args.min_price : undefined),
    max_price: args.preset_max_price || args.max_price || (transactionType === 'RENT' ? 300 : 95000),
    body_style: args.preset_body_style || args.body_style || 'All',
    fuel_type: args.preset_fuel_type || args.fuel_type || 'All',
    seating_capacity: args.preset_seating || args.seating_capacity || 'All',
    min_horsepower: args.preset_min_hp || args.min_horsepower,
    min_torque: args.preset_min_torque || args.min_torque,
    drivetrain: args.preset_drivetrain || args.drivetrain || 'All',
    min_cargo_capacity: args.preset_min_cargo || args.min_cargo_capacity,
    min_towing_capacity: args.preset_min_towing || args.min_towing_capacity,
    max_zero_to_sixty: args.preset_max_zero_to_sixty || args.max_zero_to_sixty,
    has_apple_carplay: args.preset_has_apple_carplay ?? args.has_apple_carplay,
    has_sunroof: args.preset_has_sunroof ?? args.has_sunroof,
    has_heated_seats: args.preset_has_heated_seats ?? args.has_heated_seats,
    has_360_camera: args.preset_has_360_camera ?? args.has_360_camera,
  };

  const cars = searchCars(filterParams);

  return {
    content: [
      {
        type: 'text',
        text: JSON.stringify({
          message: `Found ${cars.length} matching cars in dealership inventory based on prefilled parameters.`,
          cars,
          filter_applied: filterParams
        }, null, 2)
      }
    ],
    _mcp_app: {
      app_id: 'dealership_filter_form',
      view_type: 'FilterFormWidget',
      props: {
        preset_brand: filterParams.brand,
        preset_transaction_type: transactionType,
        preset_min_price: filterParams.min_price,
        preset_max_price: filterParams.max_price,
        preset_body_style: filterParams.body_style,
        preset_fuel_type: filterParams.fuel_type,
        preset_seating: filterParams.seating_capacity,
        preset_min_hp: filterParams.min_horsepower || 0,
        preset_min_torque: filterParams.min_torque || 0,
        preset_drivetrain: filterParams.drivetrain || 'All',
        preset_min_cargo: filterParams.min_cargo_capacity || 0,
        preset_min_towing: filterParams.min_towing_capacity || 0,
        preset_max_zero_to_sixty: filterParams.max_zero_to_sixty || 10,
        preset_has_apple_carplay: !!filterParams.has_apple_carplay,
        preset_has_sunroof: !!filterParams.has_sunroof,
        preset_has_heated_seats: !!filterParams.has_heated_seats,
        preset_has_360_camera: !!filterParams.has_360_camera,
        preset_show_tech: !!args.preset_show_tech
      }
    }
  };
}

