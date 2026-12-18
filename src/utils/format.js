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

export const formatPrice = (value) => currency.format(value);

export const formatWholePrice = (value) => wholeCurrency.format(value);

export const fileNameFromPath = (path = '') => path.split('/').pop();
