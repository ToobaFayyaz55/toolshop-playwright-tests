/** Rounds to cents, so 0.1 + 0.2 style leftovers do not break a comparison. */
export const cents = (amount: number) => Math.round(amount * 100) / 100;

/** Formats an amount the way the shop shows it, for example $1,234.50 */
export const usd = (amount: number) =>
  amount.toLocaleString('en-US', { style: 'currency', currency: 'USD' });
