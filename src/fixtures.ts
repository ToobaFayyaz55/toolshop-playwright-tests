import { test as base } from '@playwright/test';
import { ShopApi } from './api/shop-api';
import { buildCustomer, type NewCustomer } from './data/customer';
import { AccountPage } from './pages/account-page';
import { CatalogPage } from './pages/catalog-page';
import { CheckoutPage } from './pages/checkout-page';
import { ContactPage } from './pages/contact-page';
import { Header } from './pages/header';
import { LoginPage } from './pages/login-page';
import { ProductPage } from './pages/product-page';
import { RegisterPage } from './pages/register-page';

interface Fixtures {
  /** API client without a login. */
  api: ShopApi;
  /** A new customer, registered through the API for this test only. */
  customer: NewCustomer;
  /** API client logged in as `customer`. */
  customerApi: ShopApi;
  /** Opens every page as `customer`, without going through the login form. */
  signedIn: void;
  /** Gives the browser a cart that was filled through the API. */
  useCart: (cartId: string, quantity: number) => Promise<void>;

  header: Header;
  loginPage: LoginPage;
  registerPage: RegisterPage;
  catalogPage: CatalogPage;
  productPage: ProductPage;
  checkoutPage: CheckoutPage;
  contactPage: ContactPage;
  accountPage: AccountPage;
}

export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => use(new ShopApi(request)),
  customer: async ({ api }, use) => use(await api.registerWithValidAddress(buildCustomer())),
  customerApi: async ({ api, customer }, use) =>
    use(api.as(await api.getToken(customer.email, customer.password))),

  signedIn: async ({ page, api, customer }, use) => {
    const token = await api.getToken(customer.email, customer.password);
    await page.addInitScript((value) => localStorage.setItem('auth-token', value), token);
    await use();
  },

  useCart: async ({ page }, use) => {
    await use(async (cartId, quantity) => {
      await page.addInitScript(
        ([id, count]) => {
          if (sessionStorage.getItem('cart-seeded')) return;
          sessionStorage.setItem('cart-seeded', 'yes');
          sessionStorage.setItem('cart_id', id);
          sessionStorage.setItem('cart_quantity', count);
        },
        [cartId, String(quantity)] as const,
      );
    });
  },

  header: async ({ page }, use) => use(new Header(page)),
  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  registerPage: async ({ page }, use) => use(new RegisterPage(page)),
  catalogPage: async ({ page }, use) => use(new CatalogPage(page)),
  productPage: async ({ page }, use) => use(new ProductPage(page)),
  checkoutPage: async ({ page }, use) => use(new CheckoutPage(page)),
  contactPage: async ({ page }, use) => use(new ContactPage(page)),
  accountPage: async ({ page }, use) => use(new AccountPage(page)),
});

export { expect } from '@playwright/test';
