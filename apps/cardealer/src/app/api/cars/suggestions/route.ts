import { NextResponse } from 'next/server';
import { getDb } from '@/lib/db';

export const dynamic = 'force-dynamic';

export interface SearchSuggestion {
  type: 'brand' | 'model' | 'trim';
  label: string;
  subLabel?: string;
  searchValue: string;
}

export async function GET() {
  try {
    const db = getDb();

    // Distinct brands
    const brands = db.prepare(`SELECT DISTINCT name FROM brands ORDER BY name ASC`).all() as { name: string }[];

    // Distinct model names (with brand for context)
    const models = db.prepare(`
      SELECT DISTINCT m.name AS model_name, b.name AS brand_name
      FROM models m
      JOIN brands b ON m.brand_id = b.id
      ORDER BY b.name ASC, m.name ASC
    `).all() as { model_name: string; brand_name: string }[];

    // Distinct trim names (year + model + trim for context)
    const trims = db.prepare(`
      SELECT DISTINCT t.trim_name, m.name AS model_name, b.name AS brand_name, t.model_year
      FROM car_trims t
      JOIN models m ON t.model_id = m.id
      JOIN brands b ON t.brand_id = b.id
      ORDER BY t.model_year DESC, b.name ASC
      LIMIT 500
    `).all() as { trim_name: string; model_name: string; brand_name: string; model_year: number }[];

    const suggestions: SearchSuggestion[] = [
      ...brands.map((b) => ({
        type: 'brand' as const,
        label: b.name,
        subLabel: 'Manufacturer',
        searchValue: b.name,
      })),
      ...models.map((m) => ({
        type: 'model' as const,
        label: m.model_name,
        subLabel: m.brand_name,
        searchValue: m.model_name,
      })),
      ...trims.map((t) => ({
        type: 'trim' as const,
        label: t.trim_name,
        subLabel: `${t.model_year} ${t.brand_name} ${t.model_name}`,
        searchValue: `${t.brand_name} ${t.model_name} ${t.trim_name}`,
      })),
    ];

    return NextResponse.json({ suggestions });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
