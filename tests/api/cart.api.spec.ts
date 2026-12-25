import { isPlainProduct, okJson } from '../../src/api/shop-api';
import { expect, test } from '../../src/fixtures';

interface Cart {
  cart_items: { product_id: string; quantity: number }[];
}

test.describe('Cart API', () => {
  test('add, change and remove a product', async ({ api }) => {
    const [product] = await api.findProducts(1, isPlainProduct);
    const cartId = await api.cartWith([{ product, quantity: 2 }]);
    const quantities = async () =>
      (await okJson<Cart>(await api.cart(cartId))).cart_items.map((item) => item.quantity);
    expect(await quantities()).toEqual([2]);

    // Adding the same product again raises the quantity instead of adding a second line.
    await okJson(await api.addToCart(cartId, product.id, 3));
    expect(await quantities()).toEqual([5]);

    await okJson(await api.updateCart(cartId, product.id, 1));
    expect(await quantities()).toEqual([1]);

    expect((await api.removeFromCart(cartId, product.id)).status()).toBe(204);
    expect(await quantities()).toEqual([]);
  });

  // Boundary values: 1 to 99 is allowed.
  for (const { quantity, status } of [
    { quantity: 0, status: 422 },
    { quantity: 1, status: 200 },
    { quantity: 99, status: 200 },
    { quantity: 100, status: 422 },
  ]) {
    test(`adding ${quantity} of a product answers ${status}`, async ({ api }) => {
      const [product] = await api.findProducts(1, isPlainProduct);
      const cartId = await api.cartWith([]);
      expect((await api.addToCart(cartId, product.id, quantity)).status()).toBe(status);
    });
  }

  test('an unknown product cannot be added', async ({ api }) => {
    const cartId = await api.cartWith([]);
    expect((await api.addToCart(cartId, 'does-not-exist', 1)).status()).toBe(422);
  });

  test('only one Thor Hammer fits in a cart', async ({ api }) => {
    const [thor] = await api.findProducts(1, (p) => p.name === 'Thor Hammer');
    const cartId = await api.cartWith([{ product: thor, quantity: 1 }]);
    const response = await api.addToCart(cartId, thor.id, 1);
    expect(response.status()).toBe(400);
    expect((await response.json()).message).toBe('You can only have one Thor Hammer in the cart.');
  });
});
