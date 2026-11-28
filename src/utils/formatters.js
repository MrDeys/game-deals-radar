export function formatPrice(value) {
  const num = Number(value);
  if (Number.isNaN(num)) return '—';
  return num === 0 ? 'Бесплатно' : `$${num.toFixed(2)}`;
}

export function formatUnixDate(unixSeconds) {
  if (!unixSeconds || Number(unixSeconds) === 0) return 'Неизвестно';
  return new Intl.DateTimeFormat('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(Number(unixSeconds) * 1000));
}

export function getStoreIconUrl(relativePath) {
  if (!relativePath) return '';
  return `https://www.cheapshark.com${relativePath}`;
}

export function getDealRedirectUrl(dealID) {
  return `https://www.cheapshark.com/redirect?dealID=${dealID}`;
}