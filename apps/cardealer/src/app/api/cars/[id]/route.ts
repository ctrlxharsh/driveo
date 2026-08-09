import { NextRequest, NextResponse } from 'next/server';
import { CatalogService } from '@/lib/services/catalog.service';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const carId = Number(id);
    if (isNaN(carId)) {
      return NextResponse.json({ error: 'Invalid car ID' }, { status: 400 });
    }

    const car = CatalogService.getCarById(carId);
    if (!car) {
      return NextResponse.json({ error: 'Vehicle not found' }, { status: 404 });
    }

    return NextResponse.json({ car });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
