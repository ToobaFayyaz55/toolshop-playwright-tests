import type { Locator, Page } from '@playwright/test';

export interface ContactMessage {
  firstName: string;
  lastName: string;
  email: string;
  subject: string;
  message: string;
}

export class ContactPage {
  readonly attachment: Locator;
  readonly submit: Locator;
  readonly confirmation: Locator;

  constructor(private readonly page: Page) {
    this.attachment = page.getByTestId('attachment');
    this.submit = page.getByTestId('contact-submit');
    this.confirmation = page.getByText('Thanks for your message! We will contact you shortly.');
  }

  async open() {
    await this.page.goto('/contact', { waitUntil: 'domcontentloaded' });
  }

  fieldError(field: string): Locator {
    return this.page.getByTestId(`${field}-error`);
  }

  async fill(message: ContactMessage) {
    await this.page.getByTestId('first-name').fill(message.firstName);
    await this.page.getByTestId('last-name').fill(message.lastName);
    await this.page.getByTestId('email').fill(message.email);
    await this.page.getByTestId('subject').selectOption({ label: message.subject });
    await this.page.getByTestId('message').fill(message.message);
  }
}
