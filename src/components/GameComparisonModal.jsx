import { useEffect, useRef, useState } from 'react';
import {
  formatPrice,
  formatUnixDate,
  getDealRedirectUrl,
  getGameCoverUrl,
  getStoreIconUrl,
} from '../utils/formatters';

function ReputationRing({ value, max = 100, label, sublabel, color, suffix = '%' }) {
  const numeric = Number(value) || 0;
  const hasValue = numeric > 0;
  const radius = 28;
  const circumference = 2 * Math.PI * radius;
  const progress = Math.min(Math.max(numeric / max, 0), 1);
  const dashOffset = circumference * (1 - progress);

  return (
    <div className="ring-card">
      <svg viewBox="0 0 72 72" className="ring-svg">
        <circle cx="36" cy="36" r={radius} fill="none" stroke="#1e293b" strokeWidth="6" />
        {hasValue && (
          <circle
            cx="36"
            cy="36"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="6"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            transform="rotate(-90 36 36)"
          />
        )}
        <text x="36" y="40" textAnchor="middle" fontSize="14" fontWeight="800" fill="#f8fafc">
          {hasValue ? `${Math.round(numeric)}${suffix}` : '—'}
        </text>
      </svg>
      <div className="ring-text">
        <strong>{label}</strong>
        <span>{sublabel}</span>
      </div>
    </div>
  );
}

export default function GameComparisonModal({
  selectedDeal,
  storesMap,
  currency,
  usdToRub,
  onClose,
}) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const gameCacheRef = useRef(new Map());

  useEffect(() => {
    if (!selectedDeal) return;

    if (gameCacheRef.current.has(selectedDeal.gameID)) {
      setDetails(gameCacheRef.current.get(selectedDeal.gameID));
      setLoading(false);
      setError('');
      return;
    }

    const controller = new AbortController();

    async function loadGameDetails() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(
          `https://www.cheapshark.com/api/1.0/games?id=${selectedDeal.gameID}`,
          { signal: controller.signal }
        );
        if (res.status === 429) {
          throw new Error('Слишком много запросов к CheapShark. Подождите 15 секунд.');
        }
        if (!res.ok) throw new Error('Не удалось загрузить сравнение цен');
        const data = await res.json();

        gameCacheRef.current.set(selectedDeal.gameID, data);
        setDetails(data);
      } catch (err) {
        if (err.name !== 'AbortError') setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadGameDetails();
    return () => controller.abort();
  }, [selectedDeal]);

  if (!selectedDeal) return null;

  const sortedOffers = details?.deals
    ? [...details.deals].sort((a, b) => Number(a.price) - Number(b.price))
    : [];

  const cheapestEver = details?.cheapestPriceEver;
  const bestOffer = sortedOffers[0];
  const worstOffer = sortedOffers[sortedOffers.length - 1];

  const bestPrice = bestOffer ? Number(bestOffer.price) : 0;
  const worstPrice = worstOffer ? Number(worstOffer.price) : 0;
  const maxBarPrice = Math.max(worstPrice, 0.01);
  const diffSave = worstPrice - bestPrice;

  const isHistoricalLow =
    cheapestEver && bestOffer && bestPrice <= Number(cheapestEver.price);

  const mcScore = Number(selectedDeal.metacriticScore);
  const steamScore = Number(selectedDeal.steamRatingPercent);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-hero">
          <img
            src={getGameCoverUrl(selectedDeal)}
            onError={(e) => {
              if (selectedDeal.thumb && e.currentTarget.src !== selectedDeal.thumb) {
                e.currentTarget.src = selectedDeal.thumb;
              }
            }}
            alt={selectedDeal.title}
            className="modal-cover"
          />
          <button className="close-btn modal-close-float" onClick={onClose}>
            ×
          </button>
          <div className="modal-hero-overlay">
            <h2>{details?.info?.title || selectedDeal.title}</h2>
            <span className="hint">
              Дата релиза: {formatUnixDate(selectedDeal.releaseDate)}
            </span>
          </div>
        </div>

        <div className="modal-content">
          <div className="rings-grid">
            <ReputationRing
              value={steamScore}
              label="Отзывы Steam"
              sublabel={selectedDeal.steamRatingText || 'Нет данных'}
              color="#38bdf8"
            />
            <ReputationRing
              value={mcScore}
              label="Metacritic"
              sublabel={mcScore > 0 ? 'Оценка критиков' : 'Не оценивалась'}
              color={mcScore >= 75 ? '#34d399' : '#fbbf24'}
              suffix=""
            />
          </div>

          {loading && <p className="loading">Сравниваем цены во всех магазинах...</p>}
          {error && <p className="error-banner">{error}</p>}

          {details && !loading && (
            <>
              <div className={`history-banner ${isHistoricalLow ? 'best-ever' : ''}`}>
                <div>
                  <span>Исторический минимум цены: </span>
                  <strong>{formatPrice(cheapestEver?.price, currency, usdToRub)}</strong>
                  <span className="hint"> ({formatUnixDate(cheapestEver?.date)})</span>
                </div>
                {isHistoricalLow && (
                  <span className="badge badge-hot">Рекордно низкая цена!</span>
                )}
              </div>

              <div className="ladder-header">
                <h3>Лесенка цен по магазинам ({sortedOffers.length})</h3>
                {diffSave > 0.5 && (
                  <span className="ladder-diff">
                    Выгода до {formatPrice(diffSave, currency, usdToRub)} в самом дешёвом магазине
                  </span>
                )}
              </div>

              <div className="ladder-list">
                {sortedOffers.map((offer, idx) => {
                  const store = storesMap[offer.storeID];
                  const price = Number(offer.price);
                  const isBest = idx === 0 || price === bestPrice;
                  const barPercent =
                    price === 0 ? 6 : Math.max((price / maxBarPrice) * 100, 10);

                  return (
                    <div
                      key={offer.dealID}
                      className={`ladder-row ${isBest ? 'ladder-best' : ''}`}
                    >
                      <div className="ladder-top">
                        <div className="store-cell">
                          {store?.images?.icon && (
                            <img
                              src={getStoreIconUrl(store.images.icon)}
                              alt={store.storeName}
                              className="store-icon"
                            />
                          )}
                          <strong>{store?.storeName || `Store #${offer.storeID}`}</strong>
                          {isBest && <span className="badge badge-hot">Лучшая цена</span>}
                        </div>

                        <div className="offer-prices">
                          {Number(offer.savings) > 0 && (
                            <span className="badge">
                              -{Math.round(Number(offer.savings))}%
                            </span>
                          )}
                          {Number(offer.retailPrice) > price && (
                            <span className="old-price">
                              {formatPrice(offer.retailPrice, currency, usdToRub)}
                            </span>
                          )}
                          <strong className="price-now">
                            {formatPrice(price, currency, usdToRub)}
                          </strong>
                          <a
                            href={getDealRedirectUrl(offer.dealID)}
                            target="_blank"
                            rel="noreferrer"
                            className="btn-primary-link"
                          >
                            Перейти ↗
                          </a>
                        </div>
                      </div>

                      <svg viewBox="0 0 400 10" className="ladder-svg">
                        <rect x="0" y="2" width="400" height="6" rx="3" fill="#1e293b" />
                        <rect
                          x="0"
                          y="2"
                          width={(barPercent / 100) * 400}
                          height="6"
                          rx="3"
                          fill={isBest ? '#34d399' : idx === sortedOffers.length - 1 ? '#f59e0b' : '#38bdf8'}
                        />
                      </svg>
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}