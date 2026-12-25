import { isPlainProduct, okJson } from '../../src/api/shop-api';
import { buildCustomer } from '../../src/data/customer';
import { payments } from '../../src/data/payments';
import { expect, test } from '../../src/fixtures';
import { cents } from '../../src/money';

interface Invoice {
  id: string;
  invoice_number: string;
  total: number;
}

test.describe('Orders API', () => {
  for (const payment of Object.values(payments)) {
    test(`payment by ${payment.method} is accepted`, async ({ api }) => {
      const response = await api.checkPayment(payment);
      expect(response.status()).toBe(200);
      expect(await response.json()).toEqual({ message: 'Payment was successful' });
    });
  }

  test('a card without details is refused', async ({ api }) => {
    const response = await api.checkPayment({ method: 'credit-card', details: {} });
    expect(response.status()).toBe(422);
    expect(Object.keys((await response.json()).errors)).toHaveLength(4);
  });

  test('the invoice total is the sum of the cart', async ({ api, customer, customerApi }) => {
    const [first, second] = await api.findProducts(2, isPlainProduct);
    const cartId = await api.cartWith([{ product: first, quantity: 2 }, { product: second, quantity: 3 }]);
    const invoice = await okJson<Invoice>(
      await customerApi.createInvoice(cartId, customer, payments.cashOnDelivery),
    );
    expect(invoice.total).toBeCloseTo(cents(first.price * 2 + second.price * 3), 2);
  });

  test('a customer cannot open the invoice of someone else', async ({ api, customer, customerApi }) => {
    const [product] = await api.findProducts(1, isPlainProduct);
    const cartId = await api.cartWith([{ product, quantity: 1 }]);
    const invoice = await okJson<Invoice>(
      await customerApi.createInvoice(cartId, customer, payments.cashOnDelivery),
    );
    expect((await customerApi.invoice(invoice.id)).status()).toBe(200);

    const stranger = await api.registerWithValidAddress(buildCustomer());
    const strangerApi = api.as(await api.getToken(stranger.email, stranger.password));
    expect((await strangerApi.invoice(invoice.id)).status()).toBe(404);
  });
});
