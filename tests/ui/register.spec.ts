import { buildCustomer, bornYearsAgo } from '../../src/data/customer';
import { expect, test } from '../../src/fixtures';

test.describe('Registration', () => {
  test('a new customer can register and then log in', async ({ registerPage, loginPage, page }) => {
    const customer = buildCustomer();
    await registerPage.open();
    await registerPage.register(customer);

    await expect(page).toHaveURL(/\/auth\/login$/);
    await loginPage.login(customer.email, customer.password);
    await expect(page).toHaveURL(/\/account$/);
  });

  test('an email address can only be used once', async ({ customer, registerPage }) => {
    await registerPage.open();
    await registerPage.register(buildCustomer({ email: customer.email }));

    await expect(registerPage.error).toContainText('A customer with this email address already exists.');
  });

  test('someone under 18 cannot register', async ({ registerPage }) => {
    await registerPage.open();
    await registerPage.register(buildCustomer({ dob: bornYearsAgo(17) }));

    await expect(registerPage.error).toContainText('Customer must be 18 years old.');
  });

  const weakPasswords = [
    { rule: 'shorter than 8 characters', password: 'Aa1!xyz' },
    { rule: 'without a capital letter', password: 'abcdef1!' },
    { rule: 'without a number', password: 'Abcdefg!' },
    { rule: 'without a symbol', password: 'Abcdefg1' },
  ];

  for (const { rule, password } of weakPasswords) {
    test(`a password ${rule} is refused`, async ({ registerPage, page }) => {
      await registerPage.open();
      await registerPage.register(buildCustomer({ password }));

      await expect(registerPage.fieldError('password')).toBeVisible();
      await expect(page).toHaveURL(/\/auth\/register$/);
    });
  }
});
