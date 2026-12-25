import type { Locator, Page } from '@playwright/test';

export class ProductPage {
  readonly name: Locator;
  readonly price: Locator;
  readonly quantity: Locator;
  readonly increase: Locator;
  readonly decrease: Locator;
  readonly addToCart: Locator;
  readonly addToFavorites: Locator;
  readonly outOfStock: Locator;
  readonly toast: Locator;

  constructor(private readonly page: Page) {
    this.name = page.getByTestId('product-name');
    this.price = page.getByTestId('unit-price');
    this.quantity = page.getByTestId('quantity');
    this.increase = page.getByTestId('increase-quantity');
    this.decrease = page.getByTestId('decrease-quantity');
    this.addToCart = page.getByTestId('add-to-cart');
    this.addToFavorites = page.getByTestId('add-to-favorites');
    this.outOfStock = page.getByTestId('out-of-stock');
    this.toast = page.getByRole('alert');
  }

  async open(productId: string) {
    await this.page.goto(`/product/${productId}`, { waitUntil: 'domcontentloaded' });
  }
}
