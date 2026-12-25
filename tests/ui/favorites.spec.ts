import { isPlainProduct } from '../../src/api/shop-api';
import { expect, test } from '../../src/fixtures';

test.describe('Favourites', () => {
  test('a customer adds a favourite and removes it again', async ({ api, signedIn: _, productPage, accountPage }) => {
    const [product] = await api.findProducts(1, isPlainProduct);
    await productPage.open(product.id);
    await productPage.addToFavorites.click();
    await expect(productPage.toast).toContainText('Product added to your favorites list.');

    await accountPage.openFavorites();
    await expect(accountPage.favoriteNames).toHaveText([product.name]);

    await accountPage.removeFavorite(product.name);
    await expect(accountPage.favoriteNames).toHaveCount(0);
  });

  test('a visitor is told to log in first', async ({ api, productPage }) => {
    const [product] = await api.findProducts(1, isPlainProduct);
    await productPage.open(product.id);
    await productPage.addToFavorites.click();

    await expect(productPage.toast).toContainText('Unauthorized, can not add product to your favorite list.');
  });
});
