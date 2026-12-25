import { isPlainProduct } from '../../src/api/shop-api';
import { expect, test } from '../../src/fixtures';
import { cents, usd } from '../../src/money';

test.describe('Cart', () => {
  test('a product goes from its page into the cart', { tag: '@smoke' }, async ({ api, productPage, header, checkoutPage }) => {
    const [product] = await api.findProducts(1, isPlainProduct);
    await productPage.open(product.id);
    await productPage.increase.click();
    await productPage.increase.click();
    await expect(productPage.quantity).toHaveValue('3');
    await productPage.addToCart.click();

    await expect(productPage.toast).toContainText('Product added to shopping cart.');
    await expect(header.cartQuantity).toHaveText('3');

    await header.openCart();
    await expect(checkoutPage.quantity(product.name)).toHaveValue('3');
    await expect(checkoutPage.linePrice(product.name)).toHaveText(usd(cents(product.price * 3)));
    await expect(checkoutPage.total).toHaveText(usd(cents(product.price * 3)));
  });

  test('the quantity cannot go below 1', async ({ api, productPage }) => {
    const [product] = await api.findProducts(1, isPlainProduct);
    await productPage.open(product.id);
    await productPage.decrease.click();

    await expect(productPage.quantity).toHaveValue('1');
  });

  test('changing a quantity updates the total', async ({ api, useCart, checkoutPage }) => {
    const [first, second] = await api.findProducts(2, isPlainProduct);
    await useCart(await api.cartWith([{ product: first, quantity: 1 }, { product: second, quantity: 1 }]), 2);
    await checkoutPage.open();
    await expect(checkoutPage.total).toHaveText(usd(cents(first.price + second.price)));

    await checkoutPage.setQuantity(first.name, 4);
    await expect(checkoutPage.linePrice(first.name)).toHaveText(usd(cents(first.price * 4)));
    await expect(checkoutPage.total).toHaveText(usd(cents(first.price * 4 + second.price)));
  });

  test('a quantity above 99 becomes 99', async ({ api, useCart, checkoutPage }) => {
    const [product] = await api.findProducts(1, isPlainProduct);
    await useCart(await api.cartWith([{ product, quantity: 1 }]), 1);
    await checkoutPage.open();
    await checkoutPage.setQuantity(product.name, 100);

    await expect(checkoutPage.quantity(product.name)).toHaveValue('99');
    await expect(checkoutPage.total).toHaveText(usd(cents(product.price * 99)));
  });

  test('removing the last product empties the cart', async ({ api, useCart, checkoutPage }) => {
    const [first, second] = await api.findProducts(2, isPlainProduct);
    await useCart(await api.cartWith([{ product: first, quantity: 1 }, { product: second, quantity: 2 }]), 3);
    await checkoutPage.open();

    await checkoutPage.remove(first.name);
    await expect(checkoutPage.row(first.name)).toHaveCount(0);
    await expect(checkoutPage.total).toHaveText(usd(cents(second.price * 2)));

    await checkoutPage.remove(second.name);
    await expect(checkoutPage.emptyMessage).toBeVisible();
  });

  test('a product together with a rental gives 15% off', async ({ api, useCart, checkoutPage, page }) => {
    const [product] = await api.findProducts(1, isPlainProduct);
    const { data } = await (await api.products({ is_rental: 'true' })).json();
    const rental = data.find((p: { is_eco_friendly: boolean }) => !p.is_eco_friendly) ?? data[0];
    await useCart(await api.cartWith([{ product, quantity: 1 }, { product: rental, quantity: 1 }]), 2);
    await checkoutPage.open();

    const subtotal = cents(product.price + rental.price);
    await expect(page.getByTestId('cart-subtotal')).toHaveText(usd(subtotal));
    await expect(checkoutPage.total).toHaveText(usd(cents(subtotal * 0.85)));
  });
});
