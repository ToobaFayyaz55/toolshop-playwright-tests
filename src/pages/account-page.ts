import type { Locator, Page } from '@playwright/test';

export class AccountPage {
  readonly title: Locator;
  readonly favoriteNames: Locator;

  constructor(private readonly page: Page) {
    this.title = page.getByTestId('page-title');
    this.favoriteNames = page.getByTestId('product-name');
  }

  async openFavorites() {
    await this.page.goto('/account/favorites', { waitUntil: 'domcontentloaded' });
  }

  async openInvoices() {
    await this.page.goto('/account/invoices', { waitUntil: 'domcontentloaded' });
  }

  invoiceRow(invoiceNumber: string): Locator {
    return this.page.getByRole('row').filter({ hasText: invoiceNumber });
  }

  async removeFavorite(productName: string) {
    await this.page.locator('.card').filter({ hasText: productName }).getByTestId('delete').click();
  }
}
