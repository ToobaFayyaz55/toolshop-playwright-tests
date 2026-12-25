import { expect, type APIRequestContext, type APIResponse } from '@playwright/test';
import { env } from '../env';
import type { NewCustomer } from '../data/customer';
import type { Payment } from '../data/payments';

export interface Product {
  id: string;
  name: string;
  price: number;
  in_stock: boolean;
  is_rental: boolean;
  is_location_offer: boolean;
  is_eco_friendly: boolean;
  category: { id: string; name: string };
  brand: { id: string; name: string };
}

export interface Page<T> {
  current_page: number;
  data: T[];
  last_page: number;
  per_page: number;
  total: number;
}

/**
 * A thin client for the shop's REST API.
 * The methods named after an endpoint return the raw response, so tests can check status codes.
 * The helpers at the bottom are for test setup: they fail straight away if the setup did not work.
 */
export class ShopApi {
  constructor(
    private readonly request: APIRequestContext,
    private readonly token?: string,
  ) {}

  as(token: string): ShopApi {
    return new ShopApi(this.request, token);
  }

  private send(method: 'GET' | 'POST' | 'PUT' | 'DELETE', path: string, data?: unknown, params?: Record<string, string>) {
    return this.request.fetch(env.apiUrl + path, {
      method,
      data,
      params,
      headers: {
        Accept: 'application/json',
        ...(this.token ? { Authorization: `Bearer ${this.token}` } : {}),
      },
    });
  }

  // Customers
  register(customer: NewCustomer) { return this.send('POST', '/users/register', customer); }
  login(email: string, password: string) { return this.send('POST', '/users/login', { email, password }); }
  me() { return this.send('GET', '/users/me'); }
  listCustomers() { return this.send('GET', '/users'); }

  // Products
  products(params: Record<string, string> = {}) { return this.send('GET', '/products', undefined, params); }
  product(id: string) { return this.send('GET', `/products/${id}`); }
  searchProducts(q: string) { return this.send('GET', '/products/search', undefined, { q }); }
  createProduct(data: unknown) { return this.send('POST', '/products', data); }
  deleteProduct(id: string) { return this.send('DELETE', `/products/${id}`); }

  // Cart
  createCart() { return this.send('POST', '/carts', {}); }
  cart(id: string) { return this.send('GET', `/carts/${id}`); }
  addToCart(cartId: string, productId: string, quantity: number) {
    return this.send('POST', `/carts/${cartId}`, { product_id: productId, quantity });
  }
  updateCart(cartId: string, productId: string, quantity: number) {
    return this.send('PUT', `/carts/${cartId}/product/quantity`, { product_id: productId, quantity });
  }
  removeFromCart(cartId: string, productId: string) {
    return this.send('DELETE', `/carts/${cartId}/product/${productId}`);
  }

  // Payment and invoices
  checkPayment(payment: Payment) {
    return this.send('POST', '/payment/check', { payment_method: payment.method, payment_details: payment.details });
  }
  createInvoice(cartId: string, customer: NewCustomer, payment: Payment) {
    const { address } = customer;
    return this.send('POST', '/invoices', {
      billing_street: address.street,
      billing_city: address.city,
      billing_state: address.state,
      billing_country: address.country,
      billing_postal_code: address.postal_code,
      payment_method: payment.method,
      payment_details: payment.details,
      cart_id: cartId,
    });
  }
  invoices() { return this.send('GET', '/invoices'); }
  invoice(id: string) { return this.send('GET', `/invoices/${id}`); }

  // Setup helpers
  async getToken(email: string, password: string): Promise<string> {
    const body = await okJson<{ access_token: string }>(await this.login(email, password));
    return body.access_token;
  }

  /** The shop checks that city and state fit the postcode, so ask it for a matching address. */
  async registerWithValidAddress(customer: NewCustomer): Promise<NewCustomer> {
    const { country, postal_code, house_number } = customer.address;
    const found = await okJson<{ street: string; city: string; state: string }>(
      await this.send('GET', '/postcode-lookup', undefined, { country, postcode: postal_code, house_number }),
    );
    const registered = { ...customer, address: { ...customer.address, ...pick(found) } };
    await okJson(await this.register(registered));
    return registered;
  }

  /** Finds products by what a test needs, not by a fixed id: ids change when the shop's data is reset. */
  async findProducts(count: number, matches: (product: Product) => boolean): Promise<Product[]> {
    const found: Product[] = [];
    for (let page = 1, last = 1; page <= last && found.length < count; page++) {
      const body = await okJson<Page<Product>>(await this.products({ page: String(page) }));
      last = body.last_page;
      found.push(...body.data.filter(matches));
    }
    expect(found.length, 'the shop has enough matching products').toBeGreaterThanOrEqual(count);
    return found.slice(0, count);
  }

  async cartWith(items: { product: Product; quantity: number }[]): Promise<string> {
    const { id } = await okJson<{ id: string }>(await this.createCart());
    for (const { product, quantity } of items) {
      await okJson(await this.addToCart(id, product.id, quantity));
    }
    return id;
  }
}

/** Ordinary products: in stock, for sale, and without any discount that would change the price. */
export const isPlainProduct = (p: Product) =>
  p.in_stock && !p.is_rental && !p.is_location_offer && !p.is_eco_friendly && p.name !== 'Thor Hammer';

export async function okJson<T = unknown>(response: APIResponse): Promise<T> {
  expect(response.ok(), `${response.url()} answered ${response.status()}: ${await response.text()}`).toBe(true);
  return (await response.json()) as T;
}

function pick({ street, city, state }: { street: string; city: string; state: string }) {
  return { street, city, state };
}
