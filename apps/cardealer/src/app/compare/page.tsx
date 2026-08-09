import React, { Suspense } from 'react';
import CompareClient from './CompareClient';
import { Loader2 } from 'lucide-react';

export const dynamic = 'force-dynamic';

export default function ComparePage() {
  return (
    <Suspense
      fallback={
        <div className="h-96 flex flex-col items-center justify-center gap-3 text-slate-400">
          <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
          <p className="text-xs font-mono">Loading side-by-side comparison...</p>
        </div>
      }
    >
      <CompareClient />
    </Suspense>
  );
}
