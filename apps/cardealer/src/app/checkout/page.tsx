'use client';

import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ShieldCheck, AlertTriangle, Loader2, ExternalLink } from 'lucide-react';
import BuyModal from '@/components/inventory/BuyModal';

interface SessionData {
  session_id: string;
  order_id: string;
  status: 'PENDING' | 'COMPLETED' | 'EXPIRED';
  amount_usd: number;
  customer_name?: string;
  customer_email?: string;
  vehicle: {
    brand: string;
    model: string;
    trim_name: string;
    model_year: number;
    vin?: string;
    image_url?: string;
    body_style?: string;
    fuel_type?: string;
    power_hp?: number;
  };
  transaction_id?: string;
  certificate_id?: string;
}

export default function CheckoutPage() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get('session');

  const [session, setSession] = useState<SessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    if (!sessionId) {
      setError('No payment session specified.');
      setLoading(false);
      return;
    }

    fetch(`/api/payment/session/${sessionId}`)
      .then(res => res.json())
      .then(data => {
        if (data.error) throw new Error(data.error);
        setSession(data);
        if (data.status === 'PENDING') {
          setModalOpen(true);
        }
      })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, [sessionId]);

  // Build a minimal CarTrim-compatible object from the session vehicle snapshot
  const fakeCar = session
    ? {
        id: 0,
        trim_id: 0,
        model_id: 0,
        brand_id: 0,
        brand: session.vehicle.brand,
        model: session.vehicle.model,
        trim_name: session.vehicle.trim_name,
        model_year: session.vehicle.model_year,
        vin: session.vehicle.vin,
        primary_image_url: session.vehicle.image_url,
        body_style: session.vehicle.body_style || 'Sedan',
        fuel_type: session.vehicle.fuel_type || '',
        power_hp: session.vehicle.power_hp || 0,
        price_usd: session.amount_usd,
        listing_price_usd: session.amount_usd,
        inventory_id: 0,
        // Required by CarTrim type — filled with safe defaults
        market_region: 'US',
        doors: 4,
        seating_capacity: 5,
        drivetrain: '',
        transmission_type: '',
        zero_to_sixty_mph: null,
        condition: 'NEW',
        status: 'AVAILABLE',
      } as any
    : null;

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center space-y-3">
          <Loader2 className="w-8 h-8 animate-spin text-blue-600 mx-auto" />
          <p className="text-sm font-semibold text-slate-600">Loading payment session...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="max-w-sm w-full p-6 rounded-2xl bg-white border border-rose-200 shadow-lg text-center space-y-3">
          <AlertTriangle className="w-10 h-10 text-rose-500 mx-auto" />
          <h2 className="text-lg font-black text-slate-900">Session Error</h2>
          <p className="text-sm text-slate-600">{error}</p>
          <a href="/" className="inline-flex items-center gap-2 text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors">
            <ExternalLink className="w-3.5 h-3.5" />
            Return to cardealer.com
          </a>
        </div>
      </div>
    );
  }

  if (session?.status === 'EXPIRED') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="max-w-sm w-full p-6 rounded-2xl bg-white border border-amber-200 shadow-lg text-center space-y-3">
          <AlertTriangle className="w-10 h-10 text-amber-500 mx-auto" />
          <h2 className="text-lg font-black text-slate-900">Session Expired</h2>
          <p className="text-sm text-slate-600">
            This payment link has expired. Please return to the store and try again.
          </p>
          <a href="/inventory" className="inline-flex items-center gap-2 text-xs font-bold text-blue-600 hover:text-blue-800">
            <ExternalLink className="w-3.5 h-3.5" />
            Browse Inventory
          </a>
        </div>
      </div>
    );
  }

  if (session?.status === 'COMPLETED') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 px-4">
        <div className="max-w-sm w-full p-6 rounded-2xl bg-white border border-emerald-200 shadow-lg text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-emerald-50 border border-emerald-200 mx-auto flex items-center justify-center text-emerald-600">
            <ShieldCheck className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-black text-slate-900">Payment Completed</h2>
          <p className="text-sm text-slate-500">
            This order has already been paid. Thank you for your purchase!
          </p>
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-left space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-500">Transaction</span>
              <span className="font-mono font-bold text-slate-900">{session.transaction_id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Certificate</span>
              <span className="font-mono font-bold text-slate-900">{session.certificate_id}</span>
            </div>
          </div>
          <a href="/garage" className="block w-full py-3 rounded-xl bg-blue-600 text-white text-xs font-bold text-center hover:bg-blue-700 transition-colors">
            View My Garage
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      {/* Header */}
      <header className="border-b border-slate-200 bg-white px-6 py-3 flex items-center justify-between">
        <a href="/" className="flex items-center gap-2">
          <span className="text-sm font-black text-slate-900 tracking-tight">cardealer<span className="text-blue-600">.com</span></span>
        </a>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
          <span className="font-semibold">Secure Checkout</span>
        </div>
      </header>

      {/* Content — the modal renders on top of this background */}
      <div className="flex-1 flex items-center justify-center p-4">
        <div className="text-center space-y-3 max-w-xs">
          {session && (
            <>
              <div className="text-sm font-semibold text-slate-700">
                {session.vehicle.brand} {session.vehicle.model} — {session.vehicle.model_year}
              </div>
              <div className="text-xs text-slate-500">Order {session.order_id}</div>
              <div className="text-2xl font-black font-mono text-slate-900">
                ${session.amount_usd.toLocaleString()} USD
              </div>
              {!modalOpen && (
                <button
                  onClick={() => setModalOpen(true)}
                  className="mt-4 px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition-colors shadow"
                >
                  Open Payment Form
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-100 py-3 px-6 text-center text-[10px] text-slate-400">
        Powered by <span className="font-bold text-slate-600">cardealer.com</span> · 256-bit SSL · PCI-DSS Mock Compliance
      </footer>

      {/* Checkout Modal */}
      {fakeCar && (
        <BuyModal
          car={fakeCar}
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          preloadedSessionId={sessionId || undefined}
        />
      )}
    </div>
  );
}
