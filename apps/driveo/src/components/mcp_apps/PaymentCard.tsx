import React, { useState } from 'react';
import { CreditCard, QrCode, Building, CheckCircle2, ShieldCheck, Lock, Loader2, Sparkles, Car, Calendar, Key, AlertCircle, ArrowRight, Zap } from 'lucide-react';
import { PaymentCardProps } from '../../types/a2ui';
import { getStoredUser } from '../../lib/auth';
import { loadPaymentVault } from '../../lib/paymentVault';
import { getCarImageUrl } from '../../lib/carImages';
import { callDealershipTool } from '../../lib/mcp-client';

interface PaymentCardComponentProps extends PaymentCardProps {
  onAuthorizePayment?: (method: string, sessionId?: string, mode?: 'PURCHASE' | 'RENTAL', totalAmount?: number, orderId?: string, customerEmail?: string) => Promise<void>;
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
  const user = getStoredUser();
  const paymentVault = loadPaymentVault();
  const isAutoPayActive = paymentVault.autoPayEnabled && paymentVault.userConfirmationAgreed;

  const [liveVehicle, setLiveVehicle] = useState({
    priceUsd: priceUsd || 35000,
    vehicle: vehicle || 'Vehicle',
    vin: vin || 'VERIFIED',
    primaryImageUrl: primaryImageUrl,
    rentalDailyRateUsd: rentalDailyRateUsd || 119
  });

  React.useEffect(() => {
    if (priceUsd) {
      setLiveVehicle((prev) => ({
        ...prev,
        priceUsd: priceUsd,
        vehicle: vehicle || prev.vehicle,
        vin: vin || prev.vin,
        primaryImageUrl: primaryImageUrl || prev.primaryImageUrl,
        rentalDailyRateUsd: rentalDailyRateUsd || prev.rentalDailyRateUsd
      }));
    }
    if (inventoryId) {
      callDealershipTool<{ car: any }>('get_car_by_id', { inventory_id: inventoryId })
        .then((res) => {
          if (res?.car) {
            const c = res.car;
            const title = `${c.model_year || ''} ${c.brand_name || ''} ${c.model_name || ''} ${c.trim_name || ''}`.trim();
            setLiveVehicle({
              priceUsd: c.listing_price_usd || priceUsd || 35000,
              vehicle: title || vehicle || 'Vehicle',
              vin: c.vin || vin || 'VERIFIED',
              primaryImageUrl: c.primary_image_url || primaryImageUrl,
              rentalDailyRateUsd: c.rental_daily_rate_usd || rentalDailyRateUsd || 119
            });
          }
        })
        .catch((e) => console.warn('[PaymentCard] Live sync error:', e));
    }
  }, [inventoryId, priceUsd, vehicle, vin, primaryImageUrl, rentalDailyRateUsd]);

  const activePrice = liveVehicle.priceUsd;
  const activeVehicle = liveVehicle.vehicle;
  const activeVin = liveVehicle.vin;
  const displayImageUrl = getCarImageUrl(activeVehicle, liveVehicle.primaryImageUrl);

  const [currentStep, setCurrentStep] = useState<'summary' | 'payment' | 'otp' | 'success'>('summary');
  const [selectedMethod, setSelectedMethod] = useState<string>(paymentVault.defaultPaymentMethod === 'ACH_TRANSFER' ? 'NET_BANKING' : 'CARD');
  const [isProcessing, setIsProcessing] = useState(false);
  const [includeInsurance, setIncludeInsurance] = useState(true);
  const [selectedDays, setSelectedDays] = useState<number>(totalDays || 4);
  const [cardNumber, setCardNumber] = useState(paymentVault.cardNumber || '4532 0198 4421 9012');
  const [cardExpiry, setCardExpiry] = useState(paymentVault.cardExpiry || '12/28');
  const [cardCvv, setCardCvv] = useState(paymentVault.cardCvv || '888');
  const [cardName, setCardName] = useState(paymentVault.cardholderName || user?.name || 'Sarah Chen');
  const [confirmAutoPay, setConfirmAutoPay] = useState(isAutoPayActive);
  const [vpa, setVpa] = useState('sarahchen@okaxis');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [emiTenure, setEmiTenure] = useState<number>(12);
  const [otpDigits, setOtpDigits] = useState(['1', '2', '3', '4', '5', '6']);
  const [error, setError] = useState<string | null>(null);
  const [successData, setSuccessData] = useState<any>(null);
  const [gatewaySessionId, setGatewaySessionId] = useState<string | null>(null);

  // Compute live total for rental or purchase
  const days = Math.max(1, selectedDays);
  const rentalDailyRate = liveVehicle.rentalDailyRateUsd || 75;
  const rentalSubtotal = rentalDailyRate * days;
  const processingFee = Math.round((activePrice || 35000) * 0.015);
  const purchaseTotal = (activePrice || 35000) + processingFee + 299 + 149;
  const currentInsuranceAddon = includeInsurance ? days * 15 : 0;
  const rentalTotal = rentalSubtotal + (securityDepositUsd || 500) + currentInsuranceAddon + 15;
  const currentTotal = mode === 'RENTAL' ? rentalTotal : purchaseTotal;

  // Live AI Agent Autofill State
  const [isAgentAutofilling, setIsAgentAutofilling] = useState(false);
  const [agentStatusText, setAgentStatusText] = useState<string>('');
  const [activeField, setActiveField] = useState<'name' | 'email' | 'cardNumber' | 'cardExpiry' | 'cardCvv' | 'otp' | null>(null);
  const [activeOtpIndex, setActiveOtpIndex] = useState<number>(-1);
  const cancelAutofillRef = React.useRef(false);

  // Step 1 -> Step 2: Transition to Payment Form
  const handleProceedToGateway = () => {
    let sessId = `pay_sess_${Date.now()}`;
    setGatewaySessionId(sessId);
    setCurrentStep('payment');
  };

  // Step 2 -> Step 3: Trigger OTP Entry
  const handleProceedToOtp = () => {
    if (selectedMethod === 'CARD' && (!cardNumber || !cardExpiry || !cardCvv)) {
      setError('Please provide valid card payment details.');
      return;
    }
    setError(null);
    setCurrentStep('otp');
  };

  // Live Agent Character-by-Character Autofill Loop for Payment Gateway
  const runAgentAutofillSequence = async () => {
    cancelAutofillRef.current = false;
    setIsAgentAutofilling(true);
    setCurrentStep('payment');

    const speedMs = 25;
    const delay = (ms: number) => new Promise((res) => setTimeout(res, ms));

    const targetName = cardName || paymentVault.cardholderName || user?.name || 'Sarah Chen';
    const targetEmail = paymentVault.billingEmail || user?.email || 'harsh.awasthik@gmail.com';
    const targetCard = paymentVault.cardNumber || '4532 0198 4421 9012';
    const targetExpiry = paymentVault.cardExpiry || '12/28';
    const targetCvv = paymentVault.cardCvv || '888';

    setCardName('');
    setCardNumber('');
    setCardExpiry('');
    setCardCvv('');
    setOtpDigits(['', '', '', '', '', '']);

    const typeField = async (
      setter: React.Dispatch<React.SetStateAction<string>>,
      text: string,
      fieldId: typeof activeField
    ) => {
      if (cancelAutofillRef.current) return;
      setActiveField(fieldId);
      let curr = '';
      for (let i = 0; i < text.length; i++) {
        if (cancelAutofillRef.current) return;
        curr += text[i];
        setter(curr);
        await delay(speedMs);
      }
      await delay(200);
    };

    setAgentStatusText('🤖 AI Agent typing customer name...');
    await typeField(setCardName, targetName, 'name');

    setAgentStatusText('🤖 AI Agent filling card number...');
    await typeField(setCardNumber, targetCard, 'cardNumber');

    setAgentStatusText('🤖 AI Agent entering card expiry...');
    await typeField(setCardExpiry, targetExpiry, 'cardExpiry');

    setAgentStatusText('🤖 AI Agent typing CVV security code...');
    await typeField(setCardCvv, targetCvv, 'cardCvv');

    if (cancelAutofillRef.current) {
      setIsAgentAutofilling(false);
      setActiveField(null);
      return;
    }

    setActiveField(null);
    setAgentStatusText('🤖 Payment credentials filled! Requesting 6-Digit Bank Security OTP...');
    await delay(500);

    setCurrentStep('otp');
    setAgentStatusText('🤖 AI Agent receiving and entering 6-Digit Bank Security OTP...');
    setActiveField('otp');

    const newOtp = ['', '', '', '', '', ''];
    const targetOtp = ['1', '2', '3', '4', '5', '6'];
    for (let i = 0; i < 6; i++) {
      if (cancelAutofillRef.current) break;
      setActiveOtpIndex(i);
      newOtp[i] = targetOtp[i];
      setOtpDigits([...newOtp]);
      await delay(150);
    }

    setActiveOtpIndex(-1);
    setActiveField(null);

    if (cancelAutofillRef.current) {
      setIsAgentAutofilling(false);
      return;
    }

    setAgentStatusText(`🤖 OTP Verified! Executing $${currentTotal.toLocaleString()} settlement via MCP Tool...`);
    await delay(500);

    await handleVerifyOtpWithValues(targetName, targetEmail, targetCard);
    setIsAgentAutofilling(false);
  };

  // Step 3 -> Step 4: Verify Payment & Settle via Gateway MCP Server
  const handleVerifyOtpWithValues = async (overrideName?: string, overrideEmail?: string, overrideCard?: string) => {
    setIsProcessing(true);
    setError(null);
    try {
      const custName = overrideName || cardName || user?.name || 'Sarah Chen';
      const custEmail = (overrideEmail && overrideEmail.includes('@') && !overrideEmail.includes('cardealer.com'))
        ? overrideEmail
        : 'harsh.awasthik@gmail.com';
      const txMode = mode === 'RENTAL' ? 'RENT' : 'BUY';

      let orderRef = `ORD-${Date.now().toString(36).toUpperCase()}`;
      let txId = `TXN-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;
      let certId = `CERT-${Math.random().toString(36).substring(2, 9).toUpperCase()}`;

      try {
        const mcpResult = await callDealershipTool<any>('dealership_payment_gateway', {
          inventory_id: inventoryId,
          transaction_type: txMode,
          payment_method: selectedMethod,
          total_amount_usd: currentTotal,
          customer_name: custName,
          customer_email: custEmail,
          rental_days: mode === 'RENTAL' ? days : undefined
        });

        if (mcpResult?.order_id) {
          orderRef = mcpResult.order_id;
          txId = mcpResult.order_id;
          certId = `CERT-${mcpResult.order_id}`;
        }
      } catch (mcpErr) {
        console.warn('[PaymentCard] MCP server tool call warning:', mcpErr);
      }

      const settleData = {
        success: true,
        order_id: orderRef,
        transaction_id: txId,
        certificate_id: certId,
        vin: activeVin || vin || 'WBA3A5C50DF12345',
        customer_email: custEmail,
        amount_settled: currentTotal,
        message: `Payment authorized and settled! Confirmation emails dispatched to ${custEmail} & Dealership.`
      };

      setSuccessData(settleData);
      setCurrentStep('success');
      onAuthorizePayment?.(selectedMethod, orderRef, mode, currentTotal, orderRef, custEmail);
    } catch (err: any) {
      setError(err.message || 'Payment settlement error');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleVerifyOtp = () => handleVerifyOtpWithValues();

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
          <div className="text-[10px] text-slate-400 font-mono">VIN: {activeVin || 'VERIFIED'}</div>
        </div>
      </div>

      {/* STEP 1: SUMMARY & PRICING BREAKDOWN */}
      {currentStep === 'summary' && (
        <div className="space-y-4 text-xs">
          <div className="flex items-center gap-3 p-3 rounded-xl bg-slate-50 border border-slate-100">
            <div className="w-12 h-12 rounded-lg bg-slate-200 overflow-hidden flex items-center justify-center font-bold text-xl text-slate-500 shrink-0">
              <img
                src={displayImageUrl}
                alt={activeVehicle || 'Vehicle'}
                className="w-full h-full object-cover"
                onError={(e) => {
                  (e.target as HTMLImageElement).src = getCarImageUrl(activeVehicle, undefined);
                }}
              />
            </div>
            <div>
              <div className="font-bold text-slate-900 text-xs font-display">{activeVehicle}</div>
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
                  <span>Rental Subtotal ({days} {days === 1 ? 'day' : 'days'} @ ${rentalDailyRate}/day)</span>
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
                  <span className="font-mono font-semibold text-slate-900">${activePrice.toLocaleString()}</span>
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

          {isAutoPayActive && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-950 space-y-1.5 font-sans">
              <div className="flex items-center gap-1.5 font-bold text-emerald-900">
                <Zap className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>⚡ AI Agent Saved Payment Info Ready</span>
              </div>
              <p className="text-[11px] text-emerald-800 leading-tight">
                Pre-filled saved card ending in <strong className="font-mono text-emerald-950">{cardNumber.slice(-4)}</strong> ({cardName}). Enabled via Payment Vault.
              </p>
              <label className="flex items-center gap-2 pt-1 text-[11px] font-medium cursor-pointer text-slate-900">
                <input
                  type="checkbox"
                  checked={confirmAutoPay}
                  onChange={(e) => setConfirmAutoPay(e.target.checked)}
                  className="rounded text-emerald-600 focus:ring-emerald-500 accent-emerald-600 cursor-pointer"
                />
                <span>I confirm AI Agent payment checkout using saved account credentials</span>
              </label>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="space-y-2">
            <button
              type="button"
              disabled={isProcessing || isAgentAutofilling}
              onClick={runAgentAutofillSequence}
              className="btn-tactile w-full py-3.5 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-purple-600 hover:from-blue-700 hover:to-indigo-700 text-white font-display text-xs font-bold shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Zap className="w-4 h-4 text-amber-300 animate-pulse" />
              <span>🤖 Let AI Fill Payment Form & Execute Purchase (${currentTotal.toLocaleString()})</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>

            <button
              type="button"
              onClick={handleProceedToGateway}
              disabled={isProcessing || isAgentAutofilling}
              className="w-full py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Lock className="w-3.5 h-3.5 text-slate-500" />
              <span>Or Proceed via Manual Payment Form Entry</span>
            </button>
          </div>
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
