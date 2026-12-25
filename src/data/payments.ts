export type PaymentMethod =
  | 'bank-transfer'
  | 'cash-on-delivery'
  | 'credit-card'
  | 'buy-now-pay-later'
  | 'gift-card';

export interface Payment {
  method: PaymentMethod;
  /** Field names match both the API payload and the data-test ids on the payment page. */
  details: Record<string, string>;
}

const nextYear = new Date().getFullYear() + 1;

export const payments = {
  bankTransfer: {
    method: 'bank-transfer',
    details: { bank_name: 'Practice Bank', account_name: 'Test Buyer', account_number: '1234567890' },
  },
  cashOnDelivery: { method: 'cash-on-delivery', details: {} },
  creditCard: {
    method: 'credit-card',
    details: {
      credit_card_number: '1111-2222-3333-4444',
      expiration_date: `12/${nextYear}`,
      cvv: '123',
      card_holder_name: 'Test Buyer',
    },
  },
  buyNowPayLater: { method: 'buy-now-pay-later', details: { monthly_installments: '6' } },
  giftCard: { method: 'gift-card', details: { gift_card_number: 'ABCD1234EFGH5678', validation_code: 'A1B2' } },
} satisfies Record<string, Payment>;
