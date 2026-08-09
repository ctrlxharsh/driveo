import { NextRequest, NextResponse } from 'next/server';
import { CatalogService } from '@/lib/services/catalog.service';
import { FilterParams } from '@/types/car';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const params: FilterParams = {
      category: searchParams.get('category') || undefined,
      brand: searchParams.get('brand') || undefined,
      model: searchParams.get('model') || undefined,
      bodyStyle: searchParams.get('bodyStyle') || undefined,
      fuelType: searchParams.get('fuelType') || undefined,
      minPrice: searchParams.get('minPrice') ? Number(searchParams.get('minPrice')) : undefined,
      maxPrice: searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined,
      minYear: searchParams.get('minYear') ? Number(searchParams.get('minYear')) : undefined,
      maxYear: searchParams.get('maxYear') ? Number(searchParams.get('maxYear')) : undefined,
      minHp: searchParams.get('minHp') ? Number(searchParams.get('minHp')) : undefined,
      drivetrain: searchParams.get('drivetrain') || undefined,
      condition: searchParams.get('condition') || undefined,
      status: searchParams.get('status') || undefined,
      search: searchParams.get('search') || undefined,
      persona: searchParams.get('persona') || undefined,
      sortBy: (searchParams.get('sortBy') as any) || undefined,
      page: searchParams.get('page') ? Number(searchParams.get('page')) : 1,
      limit: searchParams.get('limit') ? Number(searchParams.get('limit')) : 12,
    };

    const result = CatalogService.getCars(params);
    return NextResponse.json(result);
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
