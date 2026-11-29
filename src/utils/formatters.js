export function formatPrice(value, currency = 'RUB', usdToRubRate = 100) {
  const num = Number(value);
  if (Number.isNaN(num)) return '—';
  if (num === 0) return 'Бесплатно';

  if (currency === 'RUB') {
    const rubles = Math.round(num * usdToRubRate);
    return `${rubles.toLocaleString('ru-RU')} ₽`;
  }

  return `$${num.toFixed(2)}`;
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

export function getGameCoverUrl(deal) {
  if (deal?.steamAppID) {
    return `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${deal.steamAppID}/header.jpg`;
  }
  return deal?.thumb || '';
}