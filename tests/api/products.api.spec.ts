import type { Page, Product } from '../../src/api/shop-api';
import { expect, test } from '../../src/fixtures';

test.describe('Products API', () => {
  test('the product list has the agreed shape', async ({ api }) => {
    const response = await api.products();
    expect(response.status()).toBe(200);
    const body = (await response.json()) as Page<Product>;

    expect(body.current_page).toBe(1);
    expect(body.data.length).toBeLessThanOrEqual(body.per_page);
    for (const product of body.data) {
      expect(product).toMatchObject({
        id: expect.any(String),
        name: expect.any(String),
        price: expect.any(Number),
        in_stock: expect.any(Boolean),
        category: { name: expect.any(String) },
        brand: { name: expect.any(String) },
      });
      expect(product.price).toBeGreaterThan(0);
    }
  });

  test('a price range returns only products in that range', async ({ api }) => {
    const { data } = (await (await api.products({ between: 'price,10,20' })).json()) as Page<Product>;
    expect(data.length).toBeGreaterThan(0);
    for (const { price } of data) {
      expect(price).toBeGreaterThanOrEqual(10);
      expect(price).toBeLessThanOrEqual(20);
    }
  });

  test('one product matches its entry in the list', async ({ api }) => {
    const [listed] = await api.findProducts(1, () => true);
    const { id, name, price } = await (await api.product(listed.id)).json();
    expect({ id, name, price }).toEqual({ id: listed.id, name: listed.name, price: listed.price });
  });

  test('an unknown product answers 404', async ({ api }) => {
    expect((await api.product('does-not-exist')).status()).toBe(404);
  });

  test('a product without details is refused, field by field', async ({ api }) => {
    const response = await api.createProduct({});
    expect(response.status()).toBe(422);
    const errors = await response.json();
    for (const field of ['name', 'price', 'category_id', 'brand_id']) expect(errors).toHaveProperty(field);
  });

  test('a customer cannot delete a product', async ({ api, customerApi }) => {
    const [product] = await api.findProducts(1, () => true);
    expect((await customerApi.deleteProduct(product.id)).status()).toBe(403);
    expect((await api.product(product.id)).status()).toBe(200);
  });
});
