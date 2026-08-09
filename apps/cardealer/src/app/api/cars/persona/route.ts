import { NextRequest, NextResponse } from 'next/server';
import { CatalogService } from '@/lib/services/catalog.service';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const persona = searchParams.get('persona') || 'family';
    const maxPrice = searchParams.get('maxPrice') ? Number(searchParams.get('maxPrice')) : undefined;
    const limit = searchParams.get('limit') ? Number(searchParams.get('limit')) : 6;

    const cars = CatalogService.getPersonaRecommendations(persona, maxPrice, limit);
    return NextResponse.json({ persona, cars });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
