import type { SortOption } from '../../src/pages/catalog-page';
import { expect, test } from '../../src/fixtures';

test.describe('Product catalogue', () => {
  test.beforeEach(async ({ catalogPage }) => {
    await catalogPage.open();
  });

  test('search shows only matching products', { tag: '@smoke' }, async ({ catalogPage }) => {
    await catalogPage.search('hammer');

    await expect(catalogPage.searchTerm).toHaveText('hammer');
    await expect(catalogPage.names.first()).toBeVisible();
    for (const name of await catalogPage.names.allInnerTexts()) {
      expect(name.toLowerCase()).toContain('hammer');
    }
  });

  test('search without a match says so', async ({ catalogPage }) => {
    await catalogPage.search('no such tool 123');

    await expect(catalogPage.noResults).toHaveText('There are no products found.');
    await expect(catalogPage.names).toHaveCount(0);
  });

  const priceSorts: { option: SortOption; order: string; direction: 1 | -1 }[] = [
    { option: 'price,asc', order: 'cheapest first', direction: 1 },
    { option: 'price,desc', order: 'most expensive first', direction: -1 },
  ];
  for (const { option, order, direction } of priceSorts) {
    test(`sort by price, ${order}`, async ({ catalogPage }) => {
      await catalogPage.sortBy(option);

      const prices = await catalogPage.priceValues();
      expect(prices).toEqual([...prices].sort((a, b) => (a - b) * direction));
      expect(prices[0]).not.toBe(prices.at(-1));
    });
  }

  test('the category filter agrees with the API', async ({ catalogPage, api }) => {
    await catalogPage.filterBy('Pliers');

    const pliers = await api.findProducts(1, (p) => p.category.name === 'Pliers');
    const all = await api.products({ by_category: pliers[0].category.id });
    const expected = ((await all.json()) as { data: { name: string }[] }).data.map((p) => p.name).sort();
    expect((await catalogPage.names.allInnerTexts()).map((n) => n.trim()).sort()).toEqual(expected);
  });

  test('the next page shows other products', async ({ catalogPage }) => {
    const firstPage = await catalogPage.names.allInnerTexts();
    await catalogPage.goToPage(2);

    const secondPage = await catalogPage.names.allInnerTexts();
    expect(secondPage.filter((name) => firstPage.includes(name))).toEqual([]);
  });

  test('a product card opens the matching product', async ({ catalogPage, productPage }) => {
    const name = (await catalogPage.names.first().innerText()).trim();
    const [price] = await catalogPage.priceValues();
    await catalogPage.openProduct(name);

    await expect(productPage.name).toContainText(name);
    await expect(productPage.price).toHaveText(price.toFixed(2));
  });

  test('a product that is out of stock cannot be bought', async ({ api, productPage }) => {
    const [product] = await api.findProducts(1, (p) => !p.in_stock && !p.is_rental);
    await productPage.open(product.id);

    await expect(productPage.outOfStock).toBeVisible();
    await expect(productPage.addToCart).toBeDisabled();
  });
});
