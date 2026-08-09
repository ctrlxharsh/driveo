import { NextResponse } from 'next/server';
import { CatalogService } from '@/lib/services/catalog.service';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const brands = CatalogService.getBrands();
    return NextResponse.json({ brands });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
