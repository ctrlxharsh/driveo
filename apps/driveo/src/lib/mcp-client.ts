import { getLangfuseClient } from './observability';

const MCP_SERVER_URL = (import.meta as any).env?.VITE_MCP_SERVER_URL || 'http://localhost:4000';

export interface FilterArgs {
  transaction_type?: 'BUY' | 'RENT' | string;
  preset_transaction_type?: 'BUY' | 'RENT' | string;
  min_price?: number;
  max_price?: number;
  preset_min_price?: number;
  preset_max_price?: number;
  body_style?: string;
  preset_body_style?: string;
  fuel_type?: string;
  preset_fuel_type?: string;
  min_horsepower?: number;
  preset_min_hp?: number;
  min_torque?: number;
  preset_min_torque?: number;
  drivetrain?: string;
  preset_drivetrain?: string;
  brand?: string;
  preset_brand?: string;
  seating_capacity?: number | string;
  preset_seating?: string;
  sort_by?: string;
  limit?: number;
}

export interface PaymentArgs {
  inventory_id: number;
  transaction_type: 'RENT' | 'BUY';
  payment_method: string;
  total_amount_usd: number;
  customer_name: string;
  customer_email: string;
  customer_phone?: string;
  rental_days?: number;
}

export async function checkMcpHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${MCP_SERVER_URL}/health`, { method: 'GET' });
    return res.ok;
  } catch {
    return false;
  }
}

export async function callDealershipTool<T = any>(
  toolName: string,
  args: Record<string, any> = {},
  parentTrace?: any
): Promise<T | null> {
  const langfuse = getLangfuseClient();
  const startTime = Date.now();

  const span = parentTrace?.span
    ? parentTrace.span({
        name: `mcp:${toolName}`,
        input: args
      })
    : langfuse?.span({
        name: `mcp:${toolName}`,
        input: args
      });

  try {
    const response = await fetch(`${MCP_SERVER_URL}/api/tools/call`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: Date.now(),
        name: toolName,
        arguments: args
      })
    });

    if (!response.ok) {
      console.warn(`[MCP Client] Tool call '${toolName}' failed with HTTP ${response.status}`);
      span?.end({
        output: { error: `HTTP ${response.status}` },
        level: 'WARNING'
      });
      return null;
    }

    const data = await response.json();
    let resultData: any = null;

    if (data.result?.content?.[0]?.text) {
      try {
        resultData = JSON.parse(data.result.content[0].text) as T;
      } catch {
        resultData = data.result.content[0].text as unknown as T;
      }
    } else {
      resultData = (data.result || data) as T;
    }

    span?.end({
      output: resultData,
      metadata: { durationMs: Date.now() - startTime }
    });

    return resultData;
  } catch (err) {
    console.warn(`[MCP Client] Tool execution error for '${toolName}':`, err);
    span?.end({
      statusMessage: (err as Error).message,
      level: 'ERROR'
    });
    return null;
  }
}

export async function searchCarsMcp(filters: FilterArgs = {}, parentTrace?: any): Promise<any[]> {
  const result = await callDealershipTool<{ count: number; cars: any[] }>('search_cars', filters, parentTrace);
  return result?.cars || [];
}

export async function searchBrandCarsMcp(brand: string, filters: FilterArgs = {}, parentTrace?: any): Promise<any[]> {
  const result = await callDealershipTool<{ count: number; cars: any[] }>('search_brand_cars', {
    ...filters,
    brand
  }, parentTrace);
  return result?.cars || [];
}

export async function getBrandModelsMcp(brand: string, parentTrace?: any): Promise<any[]> {
  const result = await callDealershipTool<{ brand: string; models: any[] }>('get_brand_models', { brand }, parentTrace);
  return result?.models || [];
}

export async function getDealershipBrandsMcp(parentTrace?: any): Promise<any[]> {
  const result = await callDealershipTool<{ count: number; brands: any[] }>('get_dealership_brands', {}, parentTrace);
  return result?.brands || [];
}

export async function getCarByIdMcp(inventoryId: number, parentTrace?: any): Promise<any | null> {
  const result = await callDealershipTool<{ car: any }>('get_car_by_id', { inventory_id: inventoryId }, parentTrace);
  return result?.car || null;
}

export async function getBrandCarSpecsMcp(trimId: number, brand?: string, parentTrace?: any): Promise<any | null> {
  const result = await callDealershipTool<{ specs: any }>('get_brand_car_specs', { trim_id: trimId, brand }, parentTrace);
  return result?.specs || null;
}

export async function callMcpTool(toolName: string, args: any, parentTrace?: any) {
  return callDealershipTool(toolName, args, parentTrace);
}

