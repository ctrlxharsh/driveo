import React, { useState } from 'react';
import { CreditCard, QrCode, Building, CheckCircle2, ShieldCheck, Lock, Loader2, Sparkles, Car, Calendar, Key, AlertCircle, ArrowRight } from 'lucide-react';
import { PaymentCardProps } from '../../types/a2ui';
import { useAuth } from '../../context/AuthContext';

interface PaymentCardComponentProps extends PaymentCardProps {
  onAuthorizePayment?: (method: string, sessionId?: string, mode?: 'PURCHASE' | 'RENTAL') => Promise<void>;
}

export const PaymentCard: React.FC<PaymentCardComponentProps> = ({
  inventoryId,
  vehicle,
  vin,
  primaryImageUrl,
  mode = 'PURCHASE',
  priceUsd,
  rentalDailyRateUsd = 119,
  totalDays = 4,
  securityDepositUsd = 500,
  insuranceAddonUsd = 60,
  onAuthorizePayment,
}) => {
  const { user, sessionToken, openAuthModal } = useAuth();
  const [currentStep, setCurrentStep] = useState<'summary' | 'payment' | 'otp' | 'success'>('summary');
  const [selectedMethod, setSelectedMethod] = useState<string>('CARD');
  const [isProcessing, setIsProcessing] = useState(false);
  const [includeInsurance, setIncludeInsurance] = useState(true);
  const [selectedDays, setSelectedDays] = useState<number>(totalDays || 4);
  const [cardNumber, setCardNumber] = useState('4532 0198 4421 9012');
  const [cardExpiry, setCardExpiry] = useState('12/28');
  const [cardCvv, setCardCvv] = useState('888');
  const [cardName, setCardName] = useState(user?.name || 'Sarah Chen');
  const [vpa, setVpa] = useState('sarahchen@okaxis');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [emiTenure, setEmiTenure] = useState(12);
  const [otpDigits, setOtpDigits] = useState(['1', '2', '3', '4', '5', '6']);
  const [error, setError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<any>(null);
  const [gatewaySessionId, setGatewaySessionId] = useState<string | null>(null);

  // Compute live total for rental or purchase
  const days = Math.max(1, selectedDays);
  const rentalSubtotal = rentalDailyRateUsd * days;
  const processingFee = Math.round(priceUsd * 0.015);
  const purchaseTotal = priceUsd + processingFee + 299 + 149;
  const currentInsuranceAddon = includeInsurance ? days * 15 : 0;
  const rentalTotal = rentalSubtotal + securityDepositUsd + currentInsuranceAddon + 15;
  const currentTotal = mode === 'RENTAL' ? rentalTotal : purchaseTotal;

  // Step 1 -> Step 2: Create Payment Session on Dealership Payment Gateway
  const handleProceedToGateway = async () => {
    if (!user || !sessionToken) {
      openAuthModal();
      return;
    }

    setIsProcessing(true);
    setError(null);
    try {
      const res = await fetch('/api/payment/create-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          inventoryId,
          type: mode,
          userId: user.id,
          customerName: user.name,
          customerEmail: user.email,
          session_token: sessionToken,
          includeInsurance,
          totalDays: days,
        }),
      });
      const data = await res.json();
      if (!res.ok || data.error) {
        throw new Error(data.error || 'Failed to create payment gateway session');
      }
      setGatewaySessionId(data.session_id);
      setCurrentStep('payment');
    } catch (err: any) {
      setError(err.message || 'Gateway connection error');
    } finally {
      setIsProcessing(false);
    }
  };

  // Step 2 -> Step 3: Trigger OTP
  const handleProceedToOtp = () => {
    if (selectedMethod === 'CARD' && (!cardNumber || !cardExpiry || !cardCvv)) {
      setError('Please provide valid card payment details.');
      return;
    }
    setError(null);
    setCurrentStep('otp');
  };

  // Step 3 -> Step 4: Verify Payment & Settle via Gateway
  const handleVerifyOtp = async () => {
    setIsProcessing(true);
    setError(null);
    try {
      const res = await fetch('/api/payment/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          session_id: gatewaySessionId || `pay_sess_${Date.now()}`,
          inventory_id: inventoryId,
          payment_method: selectedMethod,
          type: mode,
          userId: user?.id,
          customerName: user?.name,
          customerEmail: user?.email,
          session_token: sessionToken,
          include_insurance: includeInsurance,
          total_days: days,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Payment authorization failed');
      }

      setSuccessData(data);
      setCurrentStep('success');
      onAuthorizePayment?.(selectedMethod, data.session_id, mode);
    } catch (err: any) {
      setError(err.message || 'Payment settlement error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <div className="my-3 rounded-2xl border border-blue-200 bg-white p-5 shadow-card max-w-xl animate-in fade-in duration-200">
      {/* Top Banner */}
      <div className="flex items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 shadow-xs">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 font-mono">
              Driveo Unified Payment Gateway
            </div>
            <h4 className="text-sm font-bold text-slate-900 font-display">
              {mode === 'RENTAL' ? 'Reserve Rental Fleet Unit' : 'Instant 1-Click Acquisition'}
            </h4>
          </div>
        </div>

        <div className="text-right">
          <div className="text-lg font-black text-blue-600 font-display">
            ${currentTotal.toLocaleString()}
          </div>
          <div className="text-[10px] text-slate-400 font-mono">VIN: {vin || 'VERIFIED'}</div>
        </div>
      </div>

      {/* STEP 1: SUMMARY & PRICING BREAKDOWN */}
      {currentStep === 'summary' && (
        <div className="space-y-4 text-xs">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div className="w-12 h-12 rounded-lg bg-slate-200 overflow-hidden flex items-center justify-center font-bold text-xl text-slate-500 shrink-0">
              {primaryImageUrl ? (
                <img src={primaryImageUrl} alt={vehicle} className="w-full h-full object-cover" />
              ) : (
                <Car className="w-6 h-6 text-slate-400" />
              )}
            </div>
            <div>
              <div className="font-bold text-slate-900 text-xs font-display">{vehicle}</div>
              <div className="text-[11px] text-slate-500 font-mono">Verified Showroom Unit #{inventoryId}</div>
            </div>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50/80 border border-slate-100 space-y-2 font-sans">
            {mode === 'RENTAL' ? (
              <>
                <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80 mb-2 space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-slate-800">
                    <span className="flex items-center gap-1.5 text-emerald-800">
                      <Calendar className="w-4 h-4 text-emerald-600" />
                      Select Rental Duration:
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setSelectedDays(Math.max(1, selectedDays - 1))}
                        className="w-6 h-6 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center font-black text-slate-700 shadow-2xs cursor-pointer"
                      >
                        -
                      </button>
                      <span className="font-mono font-bold text-emerald-800 text-sm px-1">
                        {days} {days === 1 ? 'Day' : 'Days'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedDays(selectedDays + 1)}
                        className="w-6 h-6 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 flex items-center justify-center font-black text-slate-700 shadow-2xs cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap pt-1">
                    {[1, 3, 4, 7, 14, 30].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setSelectedDays(d)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold font-mono transition-all cursor-pointer ${
                          days === d
                            ? 'bg-emerald-600 text-white shadow-2xs'
                            : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-100'
                        }`}
                      >
                        {d} {d === 1 ? 'day' : 'days'}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="flex justify-between text-slate-600">
                  <span>Rental Subtotal ({days} {days === 1 ? 'day' : 'days'} @ ${rentalDailyRateUsd}/day)</span>
                  <span className="font-mono font-semibold text-slate-900">${rentalSubtotal.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Refundable Security Deposit (Held in Escrow)</span>
                  <span className="font-mono font-semibold text-emerald-700 font-bold">${securityDepositUsd.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between text-slate-600 pt-1 border-t border-slate-200/60">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={includeInsurance}
                      onChange={(e) => setIncludeInsurance(e.target.checked)}
                      className="rounded text-blue-600 focus:ring-blue-500"
                    />
                    <span>Collision Damage Waiver Protection ($15/day)</span>
                  </label>
                  <span className="font-mono font-semibold text-slate-900">${currentInsuranceAddon}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Gateway Administrative Processing Fee</span>
                  <span className="font-mono font-semibold text-slate-900">$15.00</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between text-slate-600">
                  <span>Vehicle Benchmark Purchase Price</span>
                  <span className="font-mono font-semibold text-slate-900">${priceUsd.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Processing Fee (1.5% Escrow & Verification)</span>
                  <span className="font-mono font-semibold text-slate-900">${processingFee.toLocaleString()}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Enclosed Home Delivery Carrier</span>
                  <span className="font-mono font-semibold text-slate-900">$299.00</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Official Digital Title & Registry Fee</span>
                  <span className="font-mono font-semibold text-slate-900">$149.00</span>
                </div>
              </>
            )}

            <div className="flex justify-between text-xs font-bold text-slate-900 pt-2 border-t border-slate-200">
              <span>Total Payment Due:</span>
              <span className="text-sm font-mono text-blue-600 font-black">${currentTotal.toLocaleString()}</span>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="button"
            onClick={handleProceedToGateway}
            disabled={isProcessing}
            className="btn-tactile w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-display text-xs font-bold shadow-md shadow-blue-500/20 flex items-center justify-center gap-2 cursor-pointer"
          >
            {isProcessing ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Connecting to Dealership Payment Gateway...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Proceed to Dealership Payment Gateway (${currentTotal.toLocaleString()})</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </>
            )}
          </button>
        </div>
      )}

      {/* STEP 2: PAYMENT METHOD SELECTION */}
      {currentStep === 'payment' && (
        <div className="space-y-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-900 font-display">Select Payment Method</span>
            <span className="text-[10px] font-mono text-slate-400">Order: {gatewaySessionId}</span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: 'CARD', label: 'Credit Card', icon: CreditCard },
              { id: 'UPI', label: 'Instant UPI', icon: QrCode },
              { id: 'NET_BANKING', label: 'Net Banking', icon: Building },
              { id: 'EMI', label: '0-Cost EMI', icon: Sparkles },
            ].map((m) => {
              const Icon = m.icon;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setSelectedMethod(m.id)}
                  className={`p-2.5 rounded-xl border text-center transition-all cursor-pointer ${
                    selectedMethod === m.id
                      ? 'border-blue-600 bg-blue-50/80 text-blue-900 font-bold shadow-xs'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="w-4 h-4 mx-auto mb-1 text-slate-600" />
                  <div className="text-[10px]">{m.label}</div>
                </button>
              );
            })}
          </div>

          {selectedMethod === 'CARD' && (
            <div className="space-y-2.5 p-3.5 rounded-xl bg-slate-50 border border-slate-200">
              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">Card Number</label>
                <input
                  type="text"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono text-slate-900"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">Expiry</label>
                  <input
                    type="text"
                    value={cardExpiry}
                    onChange={(e) => setCardExpiry(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono text-slate-900"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-slate-700 block mb-1">CVV</label>
                  <input
                    type="password"
                    value={cardCvv}
                    onChange={(e) => setCardCvv(e.target.value)}
                    className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono text-slate-900"
                  />
                </div>
              </div>
              <div>
                <label className="text-[11px] font-semibold text-slate-700 block mb-1">Cardholder Name</label>
                <input
                  type="text"
                  value={cardName}
                  onChange={(e) => setCardName(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
                />
              </div>
            </div>
          )}

          {selectedMethod === 'UPI' && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="text-[11px] font-semibold text-slate-700 block">Virtual Payment Address (VPA)</label>
              <input
                type="text"
                value={vpa}
                onChange={(e) => setVpa(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs font-mono text-slate-900"
              />
            </div>
          )}

          {selectedMethod === 'NET_BANKING' && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <label className="text-[11px] font-semibold text-slate-700 block">Select Authorized Bank</label>
              <select
                value={selectedBank}
                onChange={(e) => setSelectedBank(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-900"
              >
                <option value="HDFC Bank">HDFC Bank</option>
                <option value="ICICI Bank">ICICI Bank</option>
                <option value="State Bank of India">State Bank of India</option>
                <option value="Axis Bank">Axis Bank</option>
                <option value="JPMorgan Chase">JPMorgan Chase</option>
              </select>
            </div>
          )}

          {selectedMethod === 'EMI' && (
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div className="flex justify-between text-[11px] font-semibold text-slate-700">
                <span>0-Cost EMI Tenure</span>
                <span className="font-mono text-blue-600 font-bold">${Math.round(currentTotal / emiTenure).toLocaleString()}/mo</span>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[6, 12, 18, 24].map((mo) => (
                  <button
                    key={mo}
                    type="button"
                    onClick={() => setEmiTenure(mo)}
                    className={`py-1.5 rounded-lg border text-xs font-mono font-bold ${
                      emiTenure === mo ? 'bg-blue-600 text-white border-blue-600' : 'bg-white text-slate-700 border-slate-200'
                    }`}
                  >
                    {mo} Mo
                  </button>
                ))}
              </div>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCurrentStep('summary')}
              className="w-1/3 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200 cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleProceedToOtp}
              className="w-2/3 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Verify via Bank OTP</span>
            </button>
          </div>
        </div>
      )}

      {/* STEP 3: OTP VERIFICATION */}
      {currentStep === 'otp' && (
        <div className="space-y-4 text-xs text-center">
          <div>
            <h4 className="text-sm font-bold text-slate-900 font-display">256-bit Bank OTP Verification</h4>
            <p className="text-[11px] text-slate-500 font-sans mt-0.5">
              Enter 6-digit mock OTP to authorize ${currentTotal.toLocaleString()} on Dealership Gateway
            </p>
          </div>

          <div className="flex justify-center gap-2 my-3">
            {otpDigits.map((digit, idx) => (
              <input
                key={idx}
                type="text"
                maxLength={1}
                value={digit}
                onChange={(e) => {
                  const newDigits = [...otpDigits];
                  newDigits[idx] = e.target.value;
                  setOtpDigits(newDigits);
                }}
                className="w-10 h-11 text-center font-mono font-bold text-base rounded-xl border border-blue-300 bg-blue-50/50 text-blue-900 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            ))}
          </div>

          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] font-mono flex items-center justify-center gap-1.5">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Demo OTP Auto-Filled: 123456</span>
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {error}
            </div>
          )}

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setCurrentStep('payment')}
              className="w-1/3 py-2.5 rounded-xl bg-slate-100 text-slate-700 font-bold text-xs hover:bg-slate-200 cursor-pointer"
            >
              Back
            </button>
            <button
              type="button"
              onClick={handleVerifyOtp}
              disabled={isProcessing}
              className="w-2/3 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-md shadow-emerald-500/20 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Settling Dealership Gateway...</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Authorize & Settle Transaction</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

      {/* STEP 4: SUCCESS & TITLE CERTIFICATE */}
      {currentStep === 'success' && successData && (
        <div className="space-y-4 text-xs">
          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-950 text-left space-y-2">
            <div className="flex items-center gap-2 font-bold text-sm text-emerald-800 font-display">
              <CheckCircle2 className="w-5 h-5 text-emerald-600" />
              <span>Dealership Payment Gateway Transaction Settle: COMPLETED</span>
            </div>
            <p className="text-xs text-emerald-800">
              {successData.message || 'Payment successfully processed! Digital title and keypass issued.'}
            </p>
          </div>

          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5 font-mono text-[11px]">
            <div className="flex justify-between">
              <span className="text-slate-500">TRANSACTION ID:</span>
              <span className="font-bold text-slate-900">{successData.transaction_id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">{mode === 'RENTAL' ? 'RENTAL CODE:' : 'CERTIFICATE ID:'}</span>
              <span className="font-bold text-blue-600">{successData.certificate_id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">VIN:</span>
              <span className="font-bold text-slate-900">{successData.vin || vin}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">AMOUNT SETTLED:</span>
              <span className="font-bold text-emerald-700">${currentTotal.toLocaleString()} USD</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">BENEFICIARY USER:</span>
              <span className="font-bold text-slate-900">{user?.name || 'Sarah Chen'}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
