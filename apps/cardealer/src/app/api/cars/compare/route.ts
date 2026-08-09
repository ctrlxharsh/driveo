import { NextRequest, NextResponse } from 'next/server';
import { CatalogService } from '@/lib/services/catalog.service';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const idsParam = searchParams.get('ids') || '';
    const ids = idsParam
      .split(',')
      .map((id) => Number(id.trim()))
      .filter((id) => !isNaN(id) && id > 0);

    if (ids.length === 0) {
      return NextResponse.json({ cars: [] });
    }

    const cars = CatalogService.compareCars(ids);
    return NextResponse.json({ cars });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
