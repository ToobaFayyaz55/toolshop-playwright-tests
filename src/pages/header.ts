import type { Locator, Page } from '@playwright/test';

/** The navigation bar. It is on every page, so other page objects reuse it. */
export class Header {
  readonly signInLink: Locator;
  readonly accountMenu: Locator;
  readonly cartQuantity: Locator;
  private readonly mobileMenuButton: Locator;

  constructor(private readonly page: Page) {
    this.signInLink = page.getByTestId('nav-sign-in');
    this.accountMenu = page.getByTestId('nav-menu');
    this.cartQuantity = page.getByTestId('cart-quantity');
    this.mobileMenuButton = page.getByRole('button', { name: 'Toggle navigation' });
  }

  async openCart() {
    await this.expandOnMobile();
    await this.page.getByTestId('nav-cart').click();
  }

  async signOut() {
    await this.expandOnMobile();
    await this.accountMenu.click();
    await this.page.getByTestId('nav-sign-out').click();
  }

  /** On a small screen the links are behind the menu button. */
  async expandOnMobile() {
    if ((await this.mobileMenuButton.isVisible()) &&
        (await this.mobileMenuButton.getAttribute('aria-expanded')) !== 'true') {
      await this.mobileMenuButton.click();
    }
  }
}
