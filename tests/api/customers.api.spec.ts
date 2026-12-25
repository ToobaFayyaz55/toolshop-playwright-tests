import { bornYearsAgo, buildCustomer } from '../../src/data/customer';
import { expect, test } from '../../src/fixtures';

test.describe('Customers API', () => {
  test('login returns a token that identifies the customer', async ({ api, customer }) => {
    const response = await api.login(customer.email, customer.password);
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body).toMatchObject({ token_type: 'bearer', expires_in: expect.any(Number) });

    const me = await api.as(body.access_token).me();
    expect(await me.json()).toMatchObject({ email: customer.email, first_name: customer.first_name });
  });

  test('a customer profile never contains the password', async ({ customerApi }) => {
    expect(await (await customerApi.me()).json()).not.toHaveProperty('password');
  });

  test('the account is locked after 3 wrong passwords', async ({ api, customer }) => {
    for (let attempt = 1; attempt <= 3; attempt++) {
      expect((await api.login(customer.email, 'Wrong-Pass-1')).status()).toBe(401);
    }
    const response = await api.login(customer.email, customer.password);
    expect(response.status()).toBe(423);
    expect((await response.json()).error).toContain('Account locked');
  });

  test('private endpoints need a login', async ({ api }) => {
    expect((await api.me()).status()).toBe(401);
    expect((await api.invoices()).status()).toBe(401);
  });

  test('a customer cannot list other customers', async ({ customerApi }) => {
    expect((await customerApi.listCustomers()).status()).toBe(403);
  });

  // Boundary values around the minimum age of 18.
  const ages = [
    { name: 'one day before turning 18', dob: bornYearsAgo(18, 1), status: 422 },
    { name: 'one day after turning 18', dob: bornYearsAgo(18, -1), status: 201 },
  ];
  for (const { name, dob, status } of ages) {
    test(`registering ${name} answers ${status}`, async ({ api }) => {
      expect((await api.register(buildCustomer({ dob }))).status()).toBe(status);
    });
  }

  test('registering without an email says what is wrong', async ({ api }) => {
    const response = await api.register(buildCustomer({ email: '' }));
    expect(response.status()).toBe(422);
    expect(await response.json()).toHaveProperty('email');
  });
});
