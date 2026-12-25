import { expect, type Locator, type Page, type Response } from '@playwright/test';

export type SortOption = 'name,asc' | 'name,desc' | 'price,asc' | 'price,desc';

export class CatalogPage {
  readonly names: Locator;
  readonly prices: Locator;
  readonly noResults: Locator;
  readonly searchTerm: Locator;
  private readonly filtersButton: Locator;

  constructor(private readonly page: Page) {
    this.names = page.getByTestId('product-name');
    this.prices = page.getByTestId('product-price');
    this.noResults = page.getByTestId('no-results');
    this.searchTerm = page.getByTestId('search-term');
    this.filtersButton = page.getByRole('button', { name: 'Filters' });
  }

  async open() {
    await this.page.goto('/', { waitUntil: 'domcontentloaded' });
    await expect(this.names).not.toHaveCount(0);
  }

  async search(text: string) {
    await this.expandFiltersOnMobile();
    await this.page.getByTestId('search-query').fill(text);
    await this.afterProductsLoad(() => this.page.getByTestId('search-submit').click(), '/products/search');
  }

  async sortBy(option: SortOption) {
    await this.afterProductsLoad(() => this.page.getByTestId('sort').selectOption(option));
  }

  /** Ticks a category or brand by its visible name. */
  async filterBy(label: string) {
    await this.afterProductsLoad(() => this.page.getByLabel(label, { exact: true }).check());
  }

  async goToPage(page: number) {
    await this.afterProductsLoad(() => this.page.getByRole('button', { name: `Page-${page}`, exact: true }).click());
  }

  async openProduct(name: string) {
    await this.page.getByRole('heading', { name, exact: true }).click();
  }

  async priceValues(): Promise<number[]> {
    return (await this.prices.allInnerTexts()).map((text) => Number(text.replace('$', '')));
  }

  /** Does an action, then waits until the shop has answered with a new list of products. */
  private async afterProductsLoad(action: () => Promise<unknown>, path = '/products') {
    const isProductList = (r: Response) => new URL(r.url()).pathname === path && r.request().method() !== 'OPTIONS';
    const [response] = await Promise.all([this.page.waitForResponse(isProductList), action()]);
    const { data } = (await response.json()) as { data: { name: string }[] };
    await expect(this.names).toHaveText(data.map((product) => product.name));
  }

  private async expandFiltersOnMobile() {
    if (await this.filtersButton.isVisible()) await this.filtersButton.click();
  }
}
