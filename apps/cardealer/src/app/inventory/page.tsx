import React, { Suspense } from 'react';
import { CatalogService } from '@/lib/services/catalog.service';
import InventoryClient from './InventoryClient';
import { Loader2 } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default async function InventoryPage() {
  const brands = CatalogService.getBrands();
  const categories = CatalogService.getCategories();

  return (
    <Suspense
      fallback={
        <div className="h-96 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
          <p className="text-xs font-mono">Loading inventory catalog...</p>
        </div>
      }
    >
      <InventoryClient initialBrands={brands} initialCategories={categories} />
    </Suspense>
  );
}
