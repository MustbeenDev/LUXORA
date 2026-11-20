const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  minimumFractionDigits: 2,
});

const wholeCurrency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
});

/** $1,299.00 */
export const formatPrice = (value) => currency.format(value);

/** $2,000 — used for the price-range labels. */
export const formatWholePrice = (value) => wholeCurrency.format(value);

/** Turns '/images/product-1.jpg' into 'product-1.jpg'. */
export const fileNameFromPath = (path = '') => path.split('/').pop();
