import type { Locator, Page } from '@playwright/test';
import type { NewCustomer } from '../data/customer';

export class RegisterPage {
  readonly submit: Locator;
  readonly error: Locator;

  constructor(private readonly page: Page) {
    this.submit = page.getByTestId('register-submit');
    this.error = page.getByTestId('register-error');
  }

  async open() {
    await this.page.goto('/auth/register', { waitUntil: 'domcontentloaded' });
  }

  fieldError(field: string): Locator {
    return this.page.getByTestId(`${field}-error`);
  }

  async register(customer: NewCustomer) {
    const { address } = customer;
    const field = (id: string) => this.page.getByTestId(id);

    await field('first-name').fill(customer.first_name);
    await field('last-name').fill(customer.last_name);
    await field('dob').fill(customer.dob);

    // With country, postcode and house number known, the shop looks up the rest of the address.
    // Wait for that answer first, otherwise it could overwrite what we type.
    const lookup = this.page.waitForResponse((r) => r.url().includes('/postcode-lookup') && r.request().method() === 'GET');
    await field('country').selectOption(address.country);
    await field('postal_code').fill(address.postal_code);
    await field('house_number').fill(address.house_number);
    await lookup;

    await field('street').fill(address.street);
    await field('city').fill(address.city);
    await field('state').fill(address.state);
    await field('phone').fill(customer.phone);
    await field('email').fill(customer.email);
    await field('password').fill(customer.password);
    await this.submit.click();
  }
}
