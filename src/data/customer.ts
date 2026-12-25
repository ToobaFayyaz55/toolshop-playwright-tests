import { randomUUID } from 'node:crypto';

export interface Address {
  street: string;
  house_number: string;
  city: string;
  state: string;
  country: string;
  postal_code: string;
}

export interface NewCustomer {
  first_name: string;
  last_name: string;
  dob: string;
  phone: string;
  email: string;
  password: string;
  address: Address;
}

/** A date of birth that makes someone exactly `years` old, shifted by `days`. */
export function bornYearsAgo(years: number, days = 0): string {
  const date = new Date();
  date.setUTCFullYear(date.getUTCFullYear() - years);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

/** Every call gives a new email address, so tests never share an account by accident. */
export function buildCustomer(overrides: Partial<NewCustomer> = {}): NewCustomer {
  const id = randomUUID().slice(0, 8);
  return {
    first_name: 'Test',
    last_name: `Buyer${id.slice(0, 4)}`,
    dob: '1995-04-12',
    phone: '5550102030',
    email: `buyer.${id}@example.com`,
    password: `Qa!${id}Zx9`,
    address: {
      street: 'Main Street',
      house_number: '10',
      city: 'Springfield',
      state: 'Illinois',
      country: 'US',
      postal_code: '90210',
    },
    ...overrides,
  };
}
