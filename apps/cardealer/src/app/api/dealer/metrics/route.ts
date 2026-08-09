import { NextResponse } from 'next/server';
import { InventoryService } from '@/lib/services/inventory.service';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const metrics = InventoryService.getDealerMetrics();
    return NextResponse.json(metrics);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
