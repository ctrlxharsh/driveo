import React, { Suspense } from 'react';
import { Loader2 } from 'lucide-react';
import CheckoutPageClient from './page';

export const metadata = {
  title: 'Secure Checkout · cardealer.com',
  description: 'Complete your vehicle purchase securely.',
};

export default function CheckoutRoute() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center bg-slate-50">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
        </div>
      }
    >
      <CheckoutPageClient />
    </Suspense>
  );
}
