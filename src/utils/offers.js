export function getOfferStatus(offer, now = new Date()) {
  if (!offer?.enabled) return 'disabled';
  const start = offer.startAt ? new Date(offer.startAt) : null;
  const end = offer.endAt ? new Date(offer.endAt) : null;
  if (!start || !end || Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return 'disabled';
  if (now.getTime() < start.getTime()) return 'upcoming';
  if (now.getTime() >= end.getTime()) return 'expired';
  return 'active';
}

export function getEffectivePrice(product, now = new Date()) {
  const offer = product?.offer;
  if (getOfferStatus(offer, now) !== 'active') return Number(product?.price ?? 0);
  if (offer.discountType === 'fixed') return Math.max(0, Math.round((Number(product.price) - Number(offer.discountValue)) * 100) / 100);
  return Math.round(Number(product.price) * (1 - Number(offer.discountValue) / 100) * 100) / 100;
}

export function isOfferActive(product, now = new Date()) {
  return getOfferStatus(product?.offer, now) === 'active';
}

export function getOfferDiscountPercent(product) {
  const offer = product?.offer;
  if (!offer) return 0;
  if (offer.discountType === 'percentage') return Number(offer.discountValue) || 0;
  const price = Number(product.price);
  return price > 0 ? Math.round((Number(offer.discountValue) / price) * 100) : 0;
}

export function toLocalDateTimeParts(value) {
  if (!value) return { date: '', time: '' };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { date: '', time: '' };
  const pad = (number) => String(number).padStart(2, '0');
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  };
}

export function localPartsToIso(date, time) {
  if (!date || !time) return null;
  const dateTime = new Date(`${date}T${time}:00`);
  return Number.isNaN(dateTime.getTime()) ? null : dateTime.toISOString();
}
