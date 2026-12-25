import { expect, test } from '../../src/fixtures';

test.describe('Login', () => {
  test('a customer can log in and out', { tag: '@smoke' }, async ({ customer, loginPage, header, accountPage, page }) => {
    await loginPage.open();
    await loginPage.login(customer.email, customer.password);

    await expect(page).toHaveURL(/\/account$/);
    await expect(accountPage.title).toHaveText('My account');
    await header.expandOnMobile();
    await expect(header.accountMenu).toContainText(`${customer.first_name} ${customer.last_name}`);

    await header.signOut();
    await expect(page).toHaveURL(/\/auth\/login$/);
    await expect(loginPage.email).toBeVisible();
    await header.expandOnMobile();
    await expect(header.signInLink).toBeVisible();
  });

  test('a wrong password is refused', async ({ customer, loginPage, page }) => {
    await loginPage.open();
    await loginPage.login(customer.email, 'Wrong-Pass-1');

    await expect(loginPage.error).toHaveText('Invalid email or password');
    await expect(page).toHaveURL(/\/auth\/login$/);
  });

  test('empty fields show what is missing', async ({ loginPage }) => {
    await loginPage.open();
    await loginPage.submit.click();

    await expect(loginPage.emailError).toHaveText('Email is required');
    await expect(loginPage.passwordError).toHaveText('Password is required');
  });

  test('a visitor who opens an account page is sent to login', async ({ page, loginPage }) => {
    await page.goto('/account/invoices', { waitUntil: 'domcontentloaded' });

    await expect(page).toHaveURL(/\/auth\/login/);
    await expect(loginPage.email).toBeVisible();
  });
});
