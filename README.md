# Toolshop Playwright tests

[![Tests](https://github.com/ToobaFayyaz55/toolshop-playwright-tests/actions/workflows/tests.yml/badge.svg)](https://github.com/ToobaFayyaz55/toolshop-playwright-tests/actions/workflows/tests.yml)

UI and API test automation for an online tool shop, built with Playwright and TypeScript. The application under test is the [Practice Software Testing Toolshop](https://practicesoftwaretesting.com) by Testsmith, a shop made for practising testing.

This is a personal project. Its manual counterpart is [toolshop-manual-testing](https://github.com/ToobaFayyaz55/toolshop-manual-testing).

![HTML report with 70 passed tests](docs/report.png)

## What is covered

| Area | Browser tests | API tests |
|---|---|---|
| Customers | Login, logout, registration, password rules | Tokens, account lock, permissions, minimum age |
| Products | Search, sorting, category filter, paging, out of stock | Response shape, price range, 404 and validation errors |
| Cart | Quantities, totals, limits, rental discount | Add, change, remove, quantities 0, 1, 99 and 100 |
| Checkout | Customer and guest orders, declined payment, invalid cards | Five payment methods, invoice total, access to other people's invoices |
| Other | Favourites, contact form | |

A full run has 70 tests: 37 in desktop Chrome, 29 against the API, and 4 key journeys repeated on a phone-sized screen.

## Run it

You need [Node.js](https://nodejs.org) 22 or newer.

```bash
npm ci
npx playwright install chromium
npm test
npm run report
```

On Windows, double-clicking `run-tests.bat` does all of this.

Without settings, the tests use the public practice site. That site is shared, sometimes slow, and its data is reset from time to time. The tests therefore wait longer there and retry a failed test once; a test that needs the retry is reported as flaky. For steady results, run a private copy with Docker:

```bash
cp .env.example .env
npm run shop:start
npm run shop:reset
npm test
```

| Command | What it does |
|---|---|
| `npm run test:smoke` | Only the most important journeys |
| `npm run test:api` | Only the API tests |
| `npm run test:headed` | Browser tests in a visible browser, one at a time |
| `npm run ui` | Playwright's interactive mode |
| `npm run shop:stop` | Stops the Docker copy of the shop |

## How it is built

```
src/
  api/        API client, also used to prepare test data
  data/       builders for customers and payments
  pages/      page objects: one class per page, holding its locators and actions
  fixtures.ts everything a test can ask for, such as a new customer or a signed-in browser
tests/
  api/        API tests
  ui/         browser tests
shop/         Docker setup of the application under test
```

- **Tests do not depend on each other.** Each test creates its own customer and cart through the API, so all tests can run in parallel.
- **Setup goes through the API, checks go through the screen.** Only the login tests use the login form.
- **No fixed waiting times.** Tests wait for a visible result or for a specific response.
- **No fixed product ids.** Tests look for a product with the properties they need, because ids change when the shop's data is reset.
- **A declined payment is simulated** with network mocking, because the practice shop accepts every well-formed payment.
- **Failures come with evidence:** a screenshot, a video and a Playwright trace in the HTML report.

## Do the tests notice real bugs?

Passing tests only mean something if they can fail. Five faults were put into a local build of the shop, and the tests caught all five:

| Fault | Caught by |
|---|---|
| Rental discount of 7.5% instead of 15% | `cart.spec.ts` |
| Price sorting ignored | `catalog.spec.ts` |
| Expired cards accepted | `checkout.spec.ts` |
| CVV of 2 digits accepted | `checkout.spec.ts` |
| Contact message needs 51 characters instead of 50 | `contact.spec.ts` |

## Continuous integration

On every push, GitHub Actions starts a fresh copy of the shop in Docker, runs all tests and keeps the HTML report for 14 days. See [tests.yml](.github/workflows/tests.yml).

## Limits

- The tests run in Chromium only. Firefox and Safari are not covered.
- The phone run uses Playwright's device emulation, not a real phone.
