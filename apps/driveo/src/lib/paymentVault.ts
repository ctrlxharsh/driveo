export interface PaymentVault {
  cardholderName: string;
  cardNumber: string;
  cardExpiry: string;
  cardCvv: string;
  billingEmail: string;
  billingPhone: string;
  autoPayEnabled: boolean;
  userConfirmationAgreed: boolean;
  defaultPaymentMethod: 'CREDIT_CARD' | 'ACH_TRANSFER' | 'UPI';
}

const PAYMENT_VAULT_STORAGE_KEY = 'car_matchmaker_payment_vault_v1';

export const DEFAULT_PAYMENT_VAULT: PaymentVault = {
  cardholderName: 'Sarah Chen',
  cardNumber: '4532 0198 4421 9012',
  cardExpiry: '12/28',
  cardCvv: '888',
  billingEmail: 'harsh.awasthik@gmail.com',
  billingPhone: '+1 (555) 234-5678',
  autoPayEnabled: true,
  userConfirmationAgreed: true,
  defaultPaymentMethod: 'CREDIT_CARD',
};

export function loadPaymentVault(): PaymentVault {
  try {
    const raw = localStorage.getItem(PAYMENT_VAULT_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_PAYMENT_VAULT,
        ...parsed,
      };
    }
  } catch (err) {
    console.error('Failed to load payment vault from localStorage', err);
  }
  return DEFAULT_PAYMENT_VAULT;
}

export function savePaymentVault(vault: PaymentVault): void {
  try {
    localStorage.setItem(PAYMENT_VAULT_STORAGE_KEY, JSON.stringify(vault));
  } catch (err) {
    console.error('Failed to save payment vault to localStorage', err);
  }
}
