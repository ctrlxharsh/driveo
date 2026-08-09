'use client';

import React, { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { useRouter } from 'next/navigation';
import { CarTrim } from '@/types/car';
import { useAuth } from '@/context/AuthContext';
import { getCarImageUrl } from '@/lib/image-utils';
import {
  X,
  ShieldCheck,
  CreditCard,
  Smartphone,
  Building2,
  CalendarDays,
  ChevronRight,
  Lock,
  CheckCircle2,
  AlertCircle,
  Loader2,
  Sparkles,
  ArrowRight,
  Copy,
  Check,
  ShoppingCart,
  Calendar,
  Clock,
  Key,
} from 'lucide-react';

type Step = 'summary' | 'payment' | 'otp' | 'success';
type PaymentTab = 'CARD' | 'UPI' | 'NET_BANKING' | 'EMI';

interface BuyModalProps {
  car: CarTrim | null;
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
  initialMode?: 'PURCHASE' | 'RENTAL';
  preloadedSessionId?: string;
}

const BANKS = [
  'State Bank of India', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Kotak Mahindra Bank',
  'Punjab National Bank', 'Bank of Baroda', 'Canara Bank', 'IndusInd Bank', 'Yes Bank',
  'Federal Bank', 'IDFC FIRST Bank',
];

const EMI_TENURES = [6, 12, 18, 24];
const EMI_APR = 0.14; // 14% annual

function calcEmi(principal: number, months: number): number {
  const r = EMI_APR / 12;
  return Math.round((principal * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1));
}

function formatCard(val: string): string {
  return val.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim();
}

function detectCardBrand(num: string): string {
  const n = num.replace(/\s/g, '');
  if (/^4/.test(n)) return 'VISA';
  if (/^5[1-5]/.test(n)) return 'MC';
  if (/^3[47]/.test(n)) return 'AMEX';
  if (/^6/.test(n)) return 'RUPAY';
  return '';
}

export default function BuyModal({ car, isOpen, onClose, onSuccess, initialMode = 'PURCHASE', preloadedSessionId }: BuyModalProps) {
  const router = useRouter();
  const { user } = useAuth();

  const todayStr = new Date().toISOString().split('T')[0];
  const threeDaysLater = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const [mode, setMode] = useState<'PURCHASE' | 'RENTAL'>(initialMode);
  const [step, setStep] = useState<Step>('summary');
  const [tab, setTab] = useState<PaymentTab>('CARD');

  // Rental specific options
  const [startDate, setStartDate] = useState(todayStr);
  const [endDate, setEndDate] = useState(threeDaysLater);
  const [includeInsurance, setIncludeInsurance] = useState(true);

  // Session
  const [sessionId, setSessionId] = useState<string | null>(preloadedSessionId || null);
  const [creatingSession, setCreatingSession] = useState(false);
  const [sessionError, setSessionError] = useState<string | null>(null);

  // Card fields
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCvv, setCardCvv] = useState('');
  const [cardName, setCardName] = useState('');

  // UPI
  const [upiId, setUpiId] = useState('');

  // Net Banking
  const [bank, setBank] = useState('');

  // EMI
  const [emiTenure, setEmiTenure] = useState(12);

  // OTP
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [otpPhase, setOtpPhase] = useState<'loading' | 'input'>('loading');
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Processing / success
  const [isVerifying, setIsVerifying] = useState(false);
  const [successData, setSuccessData] = useState<{
    transactionId: string;
    certificateId: string;
    vin: string;
    type?: 'PURCHASE' | 'RENTAL';
    rentalCode?: string;
    depositAmount?: number;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  // Reset state whenever modal opens for a new car
  useEffect(() => {
    if (isOpen) {
      setMode(initialMode);
      setStep('summary');
      setTab('CARD');
      setStartDate(todayStr);
      setEndDate(threeDaysLater);
      setIncludeInsurance(true);
      setSessionId(preloadedSessionId || null);
      setSessionError(null);
      setCardNumber(''); setCardExpiry(''); setCardCvv(''); setCardName('');
      setUpiId(''); setBank(''); setEmiTenure(12);
      setOtp(['', '', '', '', '', '']); setOtpPhase('loading');
      setSuccessData(null); setError(null); setIsVerifying(false);
    }
  }, [isOpen, car?.inventory_id, initialMode]);

  if (!isOpen || !car) return null;

  const vehicle = car;

  // Purchase calculation
  const base = vehicle.listing_price_usd || vehicle.price_usd || 0;
  const processingFee = Math.round(base * 0.015);
  const deliveryFee = 299;
  const docFee = 149;
  const purchaseTotal = base + processingFee + deliveryFee + docFee;

  // Rental calculation
  const dailyRate = vehicle.rental_daily_rate_usd || 85;
  const securityDeposit = vehicle.security_deposit_usd || 500;
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const totalDays = Math.max(1, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));
  const rentalSubtotal = totalDays * dailyRate;
  const insuranceFee = includeInsurance ? totalDays * 15 : 0;
  const rentalServiceFee = 15;
  const rentalTotal = rentalSubtotal + securityDeposit + insuranceFee + rentalServiceFee;

  const total = mode === 'RENTAL' ? rentalTotal : purchaseTotal;
  const emiMonthly = calcEmi(total, emiTenure);
  const cardBrand = detectCardBrand(cardNumber);

  // --- Step transitions ---

  async function handleProceedToPayment() {
    setCreatingSession(true);
    setSessionError(null);
    try {
      const res = await fetch('/api/payment/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inventoryId: vehicle.inventory_id || vehicle.id,
          type: mode,
          startDate: mode === 'RENTAL' ? startDate : undefined,
          endDate: mode === 'RENTAL' ? endDate : undefined,
          includeInsurance: mode === 'RENTAL' ? includeInsurance : undefined,
          userId: user?.id,
          customerName: user?.name,
          customerEmail: user?.email,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create payment session');
      setSessionId(data.session_id);
      setStep('payment');
    } catch (err: any) {
      setSessionError(err.message);
    } finally {
      setCreatingSession(false);
    }
  }

  function validatePayment(): string | null {
    if (tab === 'CARD') {
      if (cardNumber.replace(/\s/g, '').length < 16) return 'Enter a valid 16-digit card number';
      if (!/^\d{2}\/\d{2}$/.test(cardExpiry)) return 'Enter expiry in MM/YY format';
      if (cardCvv.length < 3) return 'Enter a valid CVV';
      if (!cardName.trim()) return 'Enter name on card';
    } else if (tab === 'UPI') {
      if (!/^[\w.\-]+@[\w]+$/.test(upiId)) return 'Enter a valid UPI ID (e.g. name@bank)';
    } else if (tab === 'NET_BANKING') {
      if (!bank) return 'Select your bank';
    }
    return null;
  }

  function handlePayNow() {
    const validationError = validatePayment();
    if (validationError) { setError(validationError); return; }
    setError(null);
    setStep('otp');
    setOtpPhase('loading');
    setTimeout(() => setOtpPhase('input'), 1500);
  }

  function handleOtpChange(idx: number, val: string) {
    const digit = val.replace(/\D/g, '').slice(-1);
    const next = [...otp];
    next[idx] = digit;
    setOtp(next);
    if (digit && idx < 5) otpRefs.current[idx + 1]?.focus();
    if (next.every(d => d !== '') && next.join('').length === 6) {
      handleVerify(next.join(''));
    }
  }

  function handleOtpKeyDown(idx: number, e: React.KeyboardEvent) {
    if (e.key === 'Backspace' && !otp[idx] && idx > 0) {
      otpRefs.current[idx - 1]?.focus();
    }
  }

  function autofillOtp() {
    const demo = ['1', '2', '3', '4', '5', '6'];
    setOtp(demo);
    handleVerify('123456');
  }

  async function handleVerify(code: string) {
    if (code !== '123456') {
      setError('Invalid OTP. Use 123456 for demo.');
      return;
    }
    setIsVerifying(true);
    setError(null);
    try {
      const res = await fetch('/api/payment/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId, payment_method: tab }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || 'Payment verification failed');

      setSuccessData({
        transactionId: data.transaction_id,
        certificateId: data.certificate_id || data.rental?.rental_code,
        vin: data.vin || vehicle.vin || '—',
        type: data.type || mode,
        rentalCode: data.rental?.rental_code,
        depositAmount: data.rental?.security_deposit_usd,
      });
      setStep('success');

      confetti({
        particleCount: 140,
        spread: 80,
        origin: { y: 0.55 },
        colors: ['#38bdf8', '#2563eb', '#10b981', '#f59e0b', '#a78bfa'],
      });

      if (onSuccess) onSuccess();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setIsVerifying(false);
    }
  }

  function copyToClipboard(val: string, key: string) {
    navigator.clipboard.writeText(val);
    setCopied(key);
    setTimeout(() => setCopied(null), 1800);
  }

  function StepIndicator() {
    const steps: { key: Step; label: string }[] = [
      { key: 'summary', label: 'Summary' },
      { key: 'payment', label: 'Payment' },
      { key: 'otp', label: 'OTP' },
      { key: 'success', label: 'Done' },
    ];
    const idx = steps.findIndex(s => s.key === step);

    return (
      <div className="flex items-center justify-between mb-6">
        {steps.map((s, i) => {
          const isDone = i < idx;
          const isCurrent = i === idx;
          return (
            <React.Fragment key={s.key}>
              <div className="flex items-center gap-1.5">
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold font-mono transition-all ${
                    isDone
                      ? 'bg-emerald-500 text-white'
                      : isCurrent
                      ? 'bg-blue-600 text-white ring-4 ring-blue-100'
                      : 'bg-slate-100 text-slate-400 border border-slate-200'
                  }`}
                >
                  {isDone ? <Check className="w-3.5 h-3.5" /> : i + 1}
                </div>
                <span
                  className={`text-xs font-semibold ${
                    isCurrent ? 'text-slate-900 font-bold' : isDone ? 'text-emerald-600' : 'text-slate-400'
                  }`}
                >
                  {s.label}
                </span>
              </div>
              {i < steps.length - 1 && (
                <div className={`h-0.5 flex-1 mx-2 ${i < idx ? 'bg-emerald-400' : 'bg-slate-100'}`} />
              )}
            </React.Fragment>
          );
        })}
      </div>
    );
  }

  function renderSummary() {
    return (
      <div>
        <div className="flex items-center gap-3 mb-5">
          <div className="p-2.5 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight">Unified Payment Gateway</h3>
            <p className="text-xs text-slate-500">256-bit SSL Encrypted · Instant Reservation & Direct Settlement</p>
          </div>
        </div>

        <StepIndicator />

        {/* Mode Toggle if rentable */}
        {Boolean(vehicle.is_rentable) && (
          <div className="flex items-center p-1 rounded-2xl bg-slate-100 border border-slate-200 text-xs mb-5">
            <button
              onClick={() => setMode('PURCHASE')}
              className={`flex-1 py-2 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                mode === 'PURCHASE'
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-200'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <ShoppingCart className="w-3.5 h-3.5 text-blue-600" />
              Buy Vehicle (${purchaseTotal.toLocaleString()})
            </button>
            <button
              onClick={() => setMode('RENTAL')}
              className={`flex-1 py-2 rounded-xl font-bold transition-all flex items-center justify-center gap-1.5 cursor-pointer ${
                mode === 'RENTAL'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <CalendarDays className="w-3.5 h-3.5 text-emerald-200" />
              Rent Vehicle (${dailyRate}/day)
            </button>
          </div>
        )}

        {/* Vehicle Card Snapshot */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 mb-4 flex gap-4 items-center">
          <img
            src={getCarImageUrl(vehicle)}
            alt={vehicle.trim_name}
            className="w-24 h-18 rounded-xl object-cover border border-slate-200 shrink-0"
          />
          <div>
            <div className="flex items-center gap-1.5 mb-1">
              <span className="text-xs font-bold text-blue-600">{vehicle.brand}</span>
              <span className="text-xs font-mono text-slate-400">· {vehicle.model_year}</span>
              {mode === 'RENTAL' ? (
                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-emerald-100 text-emerald-800 border border-emerald-200">
                  RENTAL FLEET
                </span>
              ) : (
                vehicle.condition && (
                  <span className="px-1.5 py-0.5 rounded text-[9px] font-bold uppercase bg-blue-100 text-blue-700">
                    {vehicle.condition.replace(/_/g, ' ')}
                  </span>
                )
              )}
            </div>
            <h4 className="text-sm font-black text-slate-900">{vehicle.model}</h4>
            <p className="text-xs text-slate-500">{vehicle.trim_name}</p>
            {vehicle.vin && <p className="text-[10px] font-mono text-slate-400 mt-0.5">VIN: {vehicle.vin}</p>}
          </div>
        </div>

        {/* RENTAL MODE OPTIONS */}
        {mode === 'RENTAL' ? (
          <div className="space-y-4 mb-5">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-emerald-600" />
                  Pickup Date
                </label>
                <input
                  type="date"
                  min={todayStr}
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-emerald-600" />
                  Return Date
                </label>
                <input
                  type="date"
                  min={startDate}
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-xs text-slate-900 font-mono focus:outline-none focus:border-emerald-600 focus:bg-white"
                />
              </div>
            </div>

            <div
              onClick={() => setIncludeInsurance(!includeInsurance)}
              className={`p-3 rounded-xl border transition-all cursor-pointer flex items-center justify-between text-xs ${
                includeInsurance ? 'bg-emerald-50 border-emerald-300' : 'bg-slate-50 border-slate-200'
              }`}
            >
              <div className="flex items-center gap-2">
                <ShieldCheck className={`w-4 h-4 ${includeInsurance ? 'text-emerald-600' : 'text-slate-400'}`} />
                <span>Full Coverage Insurance (+$15/day)</span>
              </div>
              <input type="checkbox" checked={includeInsurance} onChange={() => {}} className="w-3.5 h-3.5 accent-emerald-600" />
            </div>

            {/* Price Breakdown */}
            <div className="rounded-2xl border border-slate-200 overflow-hidden text-xs">
              <div className="px-4 py-2 bg-slate-50 border-b border-slate-200 font-bold text-slate-600">
                Rental Fee Breakdown ({totalDays} Days)
              </div>
              <div className="flex justify-between px-4 py-2 border-b border-slate-100">
                <span className="text-slate-600">Daily Rate (${dailyRate} × {totalDays}d)</span>
                <span className="font-mono text-slate-900 font-bold">${rentalSubtotal}</span>
              </div>
              <div className="flex justify-between px-4 py-2 border-b border-slate-100">
                <span className="text-slate-600">Refundable Security Deposit</span>
                <span className="font-mono text-emerald-700 font-bold">${securityDeposit}</span>
              </div>
              {includeInsurance && (
                <div className="flex justify-between px-4 py-2 border-b border-slate-100">
                  <span className="text-slate-600">Full Coverage Insurance</span>
                  <span className="font-mono text-slate-900">${insuranceFee}</span>
                </div>
              )}
              <div className="flex justify-between px-4 py-2.5 bg-emerald-50 border-t border-emerald-200 font-bold">
                <span className="text-slate-900">Total Payment Due Today</span>
                <span className="font-mono text-emerald-700 text-sm">${rentalTotal.toLocaleString()}</span>
              </div>
            </div>
          </div>
        ) : (
          /* PURCHASE MODE OPTIONS */
          <div className="rounded-2xl border border-slate-200 overflow-hidden mb-5 text-xs">
            <div className="px-4 py-2.5 bg-slate-50 border-b border-slate-200">
              <p className="text-xs font-bold text-slate-600 uppercase tracking-wider">Purchase Price Breakdown</p>
            </div>
            {[
              { label: 'Vehicle Base Price', amount: base },
              { label: 'Processing Fee (1.5%)', amount: processingFee },
              { label: 'Home Delivery', amount: deliveryFee },
              { label: 'Documentation Fee', amount: docFee },
            ].map(({ label, amount }) => (
              <div key={label} className="flex justify-between px-4 py-2.5 border-b border-slate-100 last:border-0">
                <span className="text-slate-600">{label}</span>
                <span className="font-mono font-semibold text-slate-900">${amount.toLocaleString()}</span>
              </div>
            ))}
            <div className="flex justify-between px-4 py-3 bg-blue-50 border-t border-blue-200">
              <span className="text-sm font-black text-slate-900">Total Purchase Amount</span>
              <span className="text-sm font-black font-mono text-blue-700">${purchaseTotal.toLocaleString()}</span>
            </div>
          </div>
        )}

        {/* Trust Guarantees */}
        <div className="space-y-1.5 mb-5 text-xs text-slate-600">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>Instant digital ownership/keypass verification issued upon completion</span>
          </div>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
            <span>256-bit SSL encrypted PCI DSS compliant payment processing</span>
          </div>
        </div>

        {sessionError && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs mb-4">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {sessionError}
          </div>
        )}

        <div className="flex gap-3">
          <button onClick={onClose} className="w-1/3 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors">
            Cancel
          </button>
          <button
            onClick={handleProceedToPayment}
            disabled={creatingSession}
            className={`w-2/3 py-3 rounded-xl text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 disabled:opacity-60 shadow-sm cursor-pointer ${
              mode === 'RENTAL' ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'
            }`}
          >
            {creatingSession ? <Loader2 className="w-4 h-4 animate-spin" /> : <ChevronRight className="w-4 h-4" />}
            {creatingSession ? 'Preparing checkout...' : `Proceed to Payment Gateway`}
          </button>
        </div>
      </div>
    );
  }

  function renderPaymentMethod() {
    const tabs: { key: PaymentTab; label: string; Icon: React.ElementType }[] = [
      { key: 'CARD', label: 'Card', Icon: CreditCard },
      { key: 'UPI', label: 'UPI', Icon: Smartphone },
      { key: 'NET_BANKING', label: 'Net Banking', Icon: Building2 },
      { key: 'EMI', label: 'EMI', Icon: CalendarDays },
    ];

    return (
      <div>
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-lg font-black text-slate-900 tracking-tight">Select Payment Method</h3>
            <p className="text-xs text-slate-500">Order Ref: <span className="font-mono text-slate-700 font-bold">{sessionId}</span></p>
          </div>
          <div className="text-right">
            <span className="text-[10px] text-slate-400 uppercase font-mono block">Amount Due</span>
            <span className="text-base font-black text-slate-900 font-mono">${total.toLocaleString()}</span>
          </div>
        </div>

        <StepIndicator />

        {/* Tab Buttons */}
        <div className="grid grid-cols-4 gap-2 mb-5">
          {tabs.map(({ key: t, label, Icon }) => (
            <button
              key={t}
              onClick={() => { setTab(t); setError(null); }}
              className={`p-3 rounded-2xl border text-center transition-all flex flex-col items-center gap-1.5 cursor-pointer ${
                tab === t
                  ? 'border-blue-500 bg-blue-50 text-blue-900 shadow-sm font-bold'
                  : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
              }`}
            >
              <Icon className={`w-4 h-4 ${tab === t ? 'text-blue-600' : 'text-slate-400'}`} />
              <span className="text-xs">{label}</span>
            </button>
          ))}
        </div>

        {/* Card Tab */}
        {tab === 'CARD' && (
          <div className="space-y-3">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Card Number</label>
              <div className="relative">
                <input
                  type="text"
                  placeholder="4532 0000 0000 0000"
                  value={cardNumber}
                  onChange={e => setCardNumber(formatCard(e.target.value))}
                  maxLength={19}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
                {cardBrand && (
                  <span className="absolute right-3 top-2.5 px-2 py-0.5 rounded text-[10px] font-black font-mono bg-blue-100 text-blue-700">
                    {cardBrand}
                  </span>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">Expiry Date</label>
                <input
                  type="text"
                  placeholder="MM/YY"
                  value={cardExpiry}
                  onChange={e => {
                    let v = e.target.value.replace(/\D/g, '').slice(0, 4);
                    if (v.length >= 3) v = `${v.slice(0, 2)}/${v.slice(2)}`;
                    setCardExpiry(v);
                  }}
                  maxLength={5}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>
              <div>
                <label className="text-xs font-semibold text-slate-600 block mb-1">CVV / CVC</label>
                <input
                  type="password"
                  placeholder="•••"
                  value={cardCvv}
                  onChange={e => setCardCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  maxLength={4}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Cardholder Name</label>
              <input
                type="text"
                placeholder="Sarah Chen"
                value={cardName}
                onChange={e => setCardName(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>

            <button
              onClick={() => {
                setCardNumber('4532 0198 4421 9012');
                setCardExpiry('12/28');
                setCardCvv('888');
                setCardName(user?.name || 'Sarah Chen');
              }}
              className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 underline block"
            >
              Auto-fill Demo Card
            </button>
          </div>
        )}

        {/* UPI Tab */}
        {tab === 'UPI' && (
          <div className="space-y-4">
            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-1">Virtual Payment Address (VPA)</label>
              <input
                type="text"
                placeholder="username@bank or mobile@upi"
                value={upiId}
                onChange={e => setUpiId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm font-mono text-slate-900 focus:outline-none focus:border-blue-500 focus:bg-white"
              />
            </div>
            <button
              onClick={() => setUpiId('sarahchen@okaxis')}
              className="text-[11px] font-semibold text-blue-600 hover:text-blue-800 underline block"
            >
              Auto-fill Demo VPA
            </button>
          </div>
        )}

        {/* Net Banking Tab */}
        {tab === 'NET_BANKING' && (
          <div>
            <label className="text-xs font-semibold text-slate-600 block mb-2">Select Your Bank</label>
            <div className="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
              {BANKS.map(b => (
                <button
                  key={b}
                  onClick={() => setBank(b)}
                  className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-all ${
                    bank === b
                      ? 'border-blue-500 bg-blue-50 text-blue-700'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300'
                  }`}
                >
                  {b}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* EMI Tab */}
        {tab === 'EMI' && (
          <div className="space-y-3">
            <p className="text-xs text-slate-500">14% APR · No prepayment charges · Instant approval</p>
            <div className="grid grid-cols-4 gap-2">
              {EMI_TENURES.map(t => (
                <button
                  key={t}
                  onClick={() => setEmiTenure(t)}
                  className={`py-2.5 rounded-xl border text-xs font-bold transition-all ${
                    emiTenure === t
                      ? 'border-blue-500 bg-blue-600 text-white shadow-sm'
                      : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-blue-300'
                  }`}
                >
                  {t} mo
                </button>
              ))}
            </div>
            <div className="p-4 rounded-2xl bg-blue-50 border border-blue-200">
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-xs text-blue-600 font-medium">Monthly Installment</p>
                  <p className="text-2xl font-black text-blue-900 font-mono">${emiMonthly.toLocaleString()}</p>
                </div>
                <div className="text-right text-xs text-blue-600">
                  <p>for {emiTenure} months</p>
                  <p className="font-semibold mt-0.5">Total: ${(emiMonthly * emiTenure).toLocaleString()}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs mt-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <div className="flex gap-3 mt-4">
          <button
            onClick={() => setStep('summary')}
            className="w-1/3 py-3 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors"
          >
            Back
          </button>
          <button
            onClick={handlePayNow}
            className="w-2/3 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <Lock className="w-3.5 h-3.5" />
            Pay ${total.toLocaleString()}
          </button>
        </div>
      </div>
    );
  }

  function renderOtp() {
    return (
      <div>
        <h3 className="text-lg font-black text-slate-900 tracking-tight mb-1">Bank OTP Verification</h3>
        <p className="text-xs text-slate-500 mb-5">Verifying transaction for order {sessionId}</p>

        <StepIndicator />

        {otpPhase === 'loading' ? (
          <div className="flex flex-col items-center py-10 gap-4">
            <div className="relative">
              <div className="w-14 h-14 rounded-full border-4 border-blue-100 border-t-blue-600 animate-spin" />
              <Lock className="absolute inset-0 m-auto w-5 h-5 text-blue-600" />
            </div>
            <div className="text-center">
              <p className="text-sm font-bold text-slate-700">Connecting to your bank...</p>
              <p className="text-xs text-slate-400 mt-1">Establishing 256-bit SSL secure channel</p>
            </div>
          </div>
        ) : (
          <div className="space-y-5">
            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs text-center">
              OTP sent to your registered mobile number
            </div>

            <div>
              <label className="text-xs font-semibold text-slate-600 block mb-3 text-center">Enter 6-Digit OTP</label>
              <div className="flex gap-2 justify-center">
                {otp.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={el => { otpRefs.current[idx] = el; }}
                    type="text"
                    inputMode="numeric"
                    value={digit}
                    onChange={e => handleOtpChange(idx, e.target.value)}
                    onKeyDown={e => handleOtpKeyDown(idx, e)}
                    maxLength={1}
                    className={`w-10 h-12 text-center rounded-xl border text-lg font-black font-mono transition-all focus:outline-none ${
                      digit
                        ? 'border-blue-500 bg-blue-50 text-blue-900'
                        : 'border-slate-200 bg-slate-50 text-slate-900 focus:border-blue-400'
                    }`}
                  />
                ))}
              </div>
            </div>

            <div className="flex items-center justify-center gap-2 p-2.5 rounded-xl bg-slate-50 border border-slate-200">
              <span className="text-[10px] text-slate-500">Demo OTP:</span>
              <code className="text-xs font-mono font-bold text-blue-600 tracking-widest">1 2 3 4 5 6</code>
              <button
                onClick={autofillOtp}
                className="ml-1 px-2 py-0.5 rounded-lg bg-blue-600 text-white text-[10px] font-bold hover:bg-blue-700 transition-colors cursor-pointer"
              >
                Auto-fill
              </button>
            </div>

            {error && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                <AlertCircle className="w-4 h-4 shrink-0" />
                {error}
              </div>
            )}

            <button
              onClick={() => handleVerify(otp.join(''))}
              disabled={isVerifying || otp.some(d => !d)}
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-2 disabled:opacity-50 shadow-sm cursor-pointer"
            >
              {isVerifying ? <Loader2 className="w-4 h-4 animate-spin" /> : <ShieldCheck className="w-4 h-4" />}
              {isVerifying ? 'Verifying payment...' : 'Verify & Complete Payment'}
            </button>
          </div>
        )}
      </div>
    );
  }

  function renderSuccess() {
    if (!successData) return null;
    const isRental = successData.type === 'RENTAL';

    return (
      <div className="text-center space-y-5">
        <div className="w-16 h-16 rounded-3xl bg-emerald-50 border border-emerald-200 mx-auto flex items-center justify-center text-emerald-600">
          {isRental ? <Key className="w-8 h-8" /> : <Sparkles className="w-8 h-8" />}
        </div>

        <div>
          <span className="px-3 py-1 rounded-full text-xs font-mono font-bold uppercase tracking-wider bg-emerald-100 text-emerald-800 border border-emerald-200">
            {isRental ? 'Rental Reservation Confirmed' : 'Purchase Payment Successful'}
          </span>
          <h3 className="text-2xl font-black text-slate-900 mt-2 tracking-tight">
            {isRental ? `Vehicle Reserved: ${vehicle.brand} ${vehicle.model}` : `Congratulations on Your New ${vehicle.brand}!`}
          </h3>
          <p className="text-xs text-slate-500 mt-1 max-w-xs mx-auto">
            {isRental
              ? 'Your rental keypass has been issued and registered to your personal garage.'
              : 'Your vehicle has been successfully purchased and added to your Personal Garage.'}
          </p>
        </div>

        {/* Digital Certificate / Pass Details */}
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-left space-y-2 text-xs font-mono">
          {[
            { label: 'TRANSACTION ID', value: successData.transactionId },
            { label: isRental ? 'RENTAL KEYPASS' : 'CERTIFICATE ID', value: successData.certificateId },
            { label: 'VEHICLE VIN', value: successData.vin },
            { label: 'REGISTERED USER', value: user?.name || 'Sarah Chen' },
            ...(isRental ? [{ label: 'SECURITY DEPOSIT', value: `HELD ($${successData.depositAmount || 500} Refundable)` }] : []),
          ].map(({ label, value }) => (
            <div key={label} className="flex items-center justify-between border-b border-slate-100 pb-2 last:border-0 last:pb-0">
              <span className="text-slate-500 font-medium">{label}</span>
              <div className="flex items-center gap-1">
                <span className="font-bold text-slate-900">{value}</span>
                <button
                  onClick={() => copyToClipboard(value, label)}
                  className="p-1 text-slate-400 hover:text-slate-600 transition-colors"
                >
                  {copied === label ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="pt-2">
          <button
            onClick={() => {
              onClose();
              router.push('/garage');
            }}
            className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs tracking-wide transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
          >
            <span>View Vehicle in My Garage</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-md animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg rounded-3xl bg-white p-6 sm:p-7 border border-slate-200 text-left space-y-4 shadow-2xl overflow-hidden max-h-[92vh] overflow-y-auto">
        <button
          onClick={onClose}
          className="absolute top-5 right-5 p-1.5 rounded-full bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        {step === 'summary' && renderSummary()}
        {step === 'payment' && renderPaymentMethod()}
        {step === 'otp' && renderOtp()}
        {step === 'success' && renderSuccess()}
      </div>
    </div>
  );
}
