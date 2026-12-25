import { expect, type Locator, type Page } from '@playwright/test';
import type { Address } from '../data/customer';
import type { Payment } from '../data/payments';

/** The four checkout steps: cart, sign in, billing address, payment. */
export class CheckoutPage {
  readonly total: Locator;
  readonly emptyMessage: Locator;
  readonly signedInMessage: Locator;
  readonly paymentError: Locator;
  readonly paymentSuccess: Locator;
  readonly finish: Locator;
  readonly confirmation: Locator;

  constructor(private readonly page: Page) {
    this.total = page.getByTestId('cart-total');
    this.emptyMessage = page.getByText('The cart is empty. Nothing to display.');
    this.signedInMessage = page.getByText('you are already logged in');
    this.paymentError = page.getByTestId('payment-error-message');
    this.paymentSuccess = page.getByTestId('payment-success-message');
    this.finish = page.getByTestId('finish');
    this.confirmation = page.locator('#order-confirmation');
  }

  async open() {
    await this.page.goto('/checkout', { waitUntil: 'domcontentloaded' });
  }

  // Step 1: cart
  row(productName: string): Locator {
    return this.page.getByRole('row').filter({ hasText: productName });
  }

  linePrice(productName: string): Locator {
    return this.row(productName).getByTestId('line-price');
  }

  quantity(productName: string): Locator {
    return this.row(productName).getByTestId('product-quantity');
  }

  async setQuantity(productName: string, quantity: number) {
    await this.quantity(productName).fill(String(quantity));
    await this.quantity(productName).press('Tab');
  }

  async remove(productName: string) {
    // This button has no accessible name or test id, so the red button in the row is the best handle.
    await this.row(productName).locator('a.btn-danger').click();
  }

  async proceedFromCart() {
    await this.page.getByTestId('proceed-1').click();
  }

  // Step 2: sign in
  async proceedAsCustomer() {
    await this.page.getByTestId('proceed-2').click();
  }

  async proceedAsGuest(guest: { email: string; first_name: string; last_name: string }) {
    await this.page.getByRole('tab', { name: 'Continue as Guest' }).click();
    await this.page.getByTestId('guest-email').fill(guest.email);
    await this.page.getByTestId('guest-first-name').fill(guest.first_name);
    await this.page.getByTestId('guest-last-name').fill(guest.last_name);
    await this.page.getByTestId('guest-submit').click();
    await this.page.getByTestId('proceed-2-guest').click();
  }

  // Step 3: billing address
  async fillAddress(address: Pick<Address, 'country' | 'postal_code' | 'house_number'>) {
    await this.page.getByTestId('country').selectOption(address.country);
    await this.page.getByTestId('postal_code').fill(address.postal_code);
    await this.page.getByTestId('house_number').fill(address.house_number);
  }

  async proceedFromAddress() {
    // Street and city are filled in by the postcode lookup.
    await expect(this.page.getByTestId('street')).not.toHaveValue('');
    await expect(this.page.getByTestId('postcode-lookup-loading')).toBeHidden();
    await this.page.getByTestId('proceed-3').click();
  }

  // Step 4: payment
  async fillPayment(payment: Payment) {
    await this.page.getByTestId('payment-method').selectOption(payment.method);
    for (const [field, value] of Object.entries(payment.details)) {
      const input = this.page.getByTestId(field);
      if (field === 'monthly_installments') await input.selectOption(value);
      else await input.fill(value);
    }
  }

  /** The first click checks the payment, the second one places the order. */
  async payAndConfirm(payment: Payment) {
    await this.fillPayment(payment);
    await this.finish.click();
    await expect(this.paymentSuccess).toHaveText('Payment was successful');
    await this.finish.click();
  }

  /** Waits for the thank-you text and returns the invoice number in it. */
  async placedInvoiceNumber(): Promise<string> {
    await expect(this.confirmation).toHaveText(/Thanks for your order! Your invoice number is INV-\d+/);
    return (await this.confirmation.innerText()).match(/INV-\d+/)![0];
  }
}
