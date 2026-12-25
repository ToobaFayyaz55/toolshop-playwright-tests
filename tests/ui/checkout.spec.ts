import { isPlainProduct } from '../../src/api/shop-api';
import { buildCustomer } from '../../src/data/customer';
import { payments } from '../../src/data/payments';
import { expect, test } from '../../src/fixtures';
import { cents, usd } from '../../src/money';

test.describe('Checkout', () => {
  test('a customer buys a product and finds the invoice', { tag: '@smoke' }, async ({
    api, signedIn: _, useCart, checkoutPage, accountPage,
  }) => {
    const [product] = await api.findProducts(1, isPlainProduct);
    await useCart(await api.cartWith([{ product, quantity: 2 }]), 2);

    await test.step('go through the checkout', async () => {
      await checkoutPage.open();
      await checkoutPage.proceedFromCart();
      await checkoutPage.proceedAsCustomer();
      await checkoutPage.proceedFromAddress();
      await checkoutPage.payAndConfirm(payments.bankTransfer);
    });

    const invoiceNumber = await checkoutPage.placedInvoiceNumber();

    await test.step('check the invoice in the account', async () => {
      await accountPage.openInvoices();
      await expect(accountPage.invoiceRow(invoiceNumber)).toContainText(usd(cents(product.price * 2)));
    });
  });

  test('a guest can buy without an account', async ({ api, useCart, checkoutPage }) => {
    const guest = buildCustomer();
    const [product] = await api.findProducts(1, isPlainProduct);
    await useCart(await api.cartWith([{ product, quantity: 1 }]), 1);

    await checkoutPage.open();
    await checkoutPage.proceedFromCart();
    await checkoutPage.proceedAsGuest(guest);
    await checkoutPage.fillAddress(guest.address);
    await checkoutPage.proceedFromAddress();
    await checkoutPage.payAndConfirm(payments.creditCard);

    expect(await checkoutPage.placedInvoiceNumber()).toMatch(/^INV-/);
  });

  test('a declined payment shows the reason and places no order', async ({
    api, customerApi, signedIn: _, useCart, checkoutPage, page,
  }) => {
    // The practice shop accepts every well-formed payment, so the refusal is simulated here.
    await page.route('**/payment/check', (route) =>
      route.fulfill({ status: 422, json: { error: 'Card declined by the bank' } }),
    );
    const [product] = await api.findProducts(1, isPlainProduct);
    await useCart(await api.cartWith([{ product, quantity: 1 }]), 1);

    await checkoutPage.open();
    await checkoutPage.proceedFromCart();
    await checkoutPage.proceedAsCustomer();
    await checkoutPage.proceedFromAddress();
    await checkoutPage.fillPayment(payments.creditCard);
    await checkoutPage.finish.click();

    await expect(checkoutPage.paymentError).toHaveText('Card declined by the bank');
    await expect(checkoutPage.confirmation).toBeHidden();
    expect((await (await customerApi.invoices()).json()).total).toBe(0);
  });

  const badCards = [
    { problem: 'an expired card', details: { expiration_date: '01/2020' }, message: 'Expiration date must be in the future.' },
    { problem: 'a card number that is too short', details: { credit_card_number: '1111-2222' }, message: 'Invalid card number format.' },
    { problem: 'a CVV with 2 digits', details: { cvv: '12' }, message: 'CVV must be 3 or 4 digits.' },
  ];

  for (const { problem, details, message } of badCards) {
    test(`${problem} cannot be used`, async ({ api, signedIn: _, useCart, checkoutPage, page }) => {
      const [product] = await api.findProducts(1, isPlainProduct);
      await useCart(await api.cartWith([{ product, quantity: 1 }]), 1);
      await checkoutPage.open();
      await checkoutPage.proceedFromCart();
      await checkoutPage.proceedAsCustomer();
      await checkoutPage.proceedFromAddress();
      await checkoutPage.fillPayment({
        method: 'credit-card',
        details: { ...payments.creditCard.details, ...details },
      });

      await expect(page.getByText(message)).toBeVisible();
      await expect(checkoutPage.finish).toBeDisabled();
    });
  }
});
