import React, { useState, useEffect } from 'react';
import { X, Check, ShieldCheck, CreditCard, Lock, Zap, AlertCircle } from 'lucide-react';
import { PaymentVault, loadPaymentVault, savePaymentVault } from '../lib/paymentVault';

interface PaymentVaultModalProps {
  isOpen: boolean;
  vault: PaymentVault;
  onClose: () => void;
  onSaveVault: (newVault: PaymentVault) => void;
}

export const PaymentVaultModal: React.FC<PaymentVaultModalProps> = ({
  isOpen,
  vault,
  onClose,
  onSaveVault,
}) => {
  const [formData, setFormData] = useState<PaymentVault>(vault);
  const [savedSuccess, setSavedSuccess] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setFormData(loadPaymentVault());
      setValidationError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleToggleAutoPay = (enabled: boolean) => {
    if (enabled && !formData.userConfirmationAgreed) {
      setValidationError('You must check the confirmation tickbox before enabling AI Agent Auto-Pay.');
      return;
    }
    setValidationError(null);
    setFormData((prev) => ({ ...prev, autoPayEnabled: enabled }));
  };

  const handleConfirmationCheckbox = (checked: boolean) => {
    setValidationError(null);
    setFormData((prev) => ({
      ...prev,
      userConfirmationAgreed: checked,
      // If user unchecks confirmation, disable autoPay
      autoPayEnabled: checked ? prev.autoPayEnabled : false,
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.autoPayEnabled && !formData.userConfirmationAgreed) {
      setValidationError('Explicit user confirmation tickbox is required when Auto-Pay is enabled.');
      return;
    }

    savePaymentVault(formData);
    onSaveVault(formData);
    setSavedSuccess(true);
    setTimeout(() => {
      setSavedSuccess(false);
      onClose();
    }, 450);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-sm p-4 animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl border border-emerald-200">
              <CreditCard className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 font-display">
                Payment Vault & AI Auto-Pay Settings
              </h2>
              <p className="text-xs text-slate-500">
                Manage saved payment credentials and AI Agent checkout permissions
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Content */}
        <form onSubmit={handleSubmit} className="p-6 space-y-5 overflow-y-auto">
          {/* Virtual Card Graphic */}
          <div className="relative rounded-2xl p-5 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white shadow-lg overflow-hidden border border-slate-700">
            <div className="absolute top-0 right-0 p-8 opacity-10 pointer-events-none">
              <CreditCard className="w-36 h-36 text-white" />
            </div>
            
            <div className="flex justify-between items-start mb-6">
              <div>
                <span className="text-[10px] font-mono font-bold tracking-widest text-emerald-400 uppercase">
                  DRIVEO SECURE PAY
                </span>
                <div className="text-xs font-semibold text-slate-300">
                  {formData.cardholderName || 'CARDHOLDER NAME'}
                </div>
              </div>
              <div className="flex items-center gap-1 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-400/40 text-[10px] text-emerald-300 font-bold font-mono">
                <ShieldCheck className="w-3 h-3 text-emerald-400" />
                <span>256-BIT ESCROW</span>
              </div>
            </div>

            <div className="font-mono text-base tracking-widest font-bold my-3 text-slate-100">
              {formData.cardNumber || '•••• •••• •••• ••••'}
            </div>

            <div className="flex justify-between items-end text-xs font-mono text-slate-300">
              <div>
                <span className="text-[9px] uppercase text-slate-400 block">EXPIRES</span>
                <span>{formData.cardExpiry || 'MM/YY'}</span>
              </div>
              <div>
                <span className="text-[9px] uppercase text-slate-400 block">CVV</span>
                <span>***</span>
              </div>
              <div className="font-bold text-blue-300 uppercase tracking-wider text-xs">
                {formData.defaultPaymentMethod}
              </div>
            </div>
          </div>

          {/* Auto-Pay & Prefill Toggle Banner */}
          <div className={`p-4 rounded-xl border transition-all ${
            formData.autoPayEnabled
              ? 'bg-emerald-50/80 border-emerald-300 text-emerald-950 shadow-xs'
              : 'bg-slate-50 border-slate-200 text-slate-700'
          }`}>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-lg ${formData.autoPayEnabled ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-600'}`}>
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold text-xs">
                    AI Agent Auto-Prefill & Express Checkout
                  </div>
                  <div className="text-[11px] opacity-80">
                    Allows the AI agent & payment MCP app to auto-fill saved details for 1-click checkout.
                  </div>
                </div>
              </div>

              {/* Toggle Switch */}
              <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-2">
                <input
                  type="checkbox"
                  checked={formData.autoPayEnabled}
                  onChange={(e) => handleToggleAutoPay(e.target.checked)}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600"></div>
              </label>
            </div>

            {/* Mandatory User Confirmation Checkbox */}
            <div className="mt-3 pt-3 border-t border-emerald-200/60 flex items-start gap-2 text-xs">
              <input
                type="checkbox"
                id="userConfirmationCheck"
                checked={formData.userConfirmationAgreed}
                onChange={(e) => handleConfirmationCheckbox(e.target.checked)}
                className="mt-0.5 rounded text-emerald-600 focus:ring-emerald-500 cursor-pointer accent-emerald-600"
              />
              <label htmlFor="userConfirmationCheck" className="text-[11px] font-medium leading-tight cursor-pointer">
                <span className="font-bold text-slate-900">Confirmation Required:</span> I explicitly authorize the Driveo AI Agent & Payment MCP App to traverse my saved payment details and execute payments/orders upon my request.
              </label>
            </div>
          </div>

          {validationError && (
            <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}

          {/* Card & Billing Information Fields */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Saved Payment Credentials
            </h3>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Cardholder Full Name
              </label>
              <input
                type="text"
                value={formData.cardholderName}
                onChange={(e) => setFormData({ ...formData, cardholderName: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                placeholder="Sarah Chen"
                required
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                Card Number
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={formData.cardNumber}
                  onChange={(e) => setFormData({ ...formData, cardNumber: e.target.value })}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="4532 0198 4421 9012"
                  required
                />
                <CreditCard className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Expiry Date (MM/YY)
                </label>
                <input
                  type="text"
                  value={formData.cardExpiry}
                  onChange={(e) => setFormData({ ...formData, cardExpiry: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="12/28"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Security Code (CVV)
                </label>
                <div className="relative">
                  <input
                    type="password"
                    maxLength={4}
                    value={formData.cardCvv}
                    onChange={(e) => setFormData({ ...formData, cardCvv: e.target.value })}
                    className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-mono text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                    placeholder="888"
                    required
                  />
                  <Lock className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Billing Email
                </label>
                <input
                  type="email"
                  value={formData.billingEmail}
                  onChange={(e) => setFormData({ ...formData, billingEmail: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="harsh.awasthik@gmail.com"
                  required
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Billing Phone
                </label>
                <input
                  type="text"
                  value={formData.billingPhone}
                  onChange={(e) => setFormData({ ...formData, billingPhone: e.target.value })}
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-mono text-slate-900 focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  placeholder="+1 (555) 234-5678"
                  required
                />
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="pt-3 flex items-center justify-end gap-2.5 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn-tactile px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md shadow-emerald-500/20 flex items-center gap-1.5 cursor-pointer"
            >
              {savedSuccess ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>Saved Payment Vault!</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" />
                  <span>Save Payment Vault</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
