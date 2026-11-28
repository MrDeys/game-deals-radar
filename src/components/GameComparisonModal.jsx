import { useEffect, useState } from 'react';
import { formatPrice, formatUnixDate, getDealRedirectUrl, getStoreIconUrl } from '../utils/formatters';

export default function GameComparisonModal({ selectedDeal, storesMap, onClose }) {
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!selectedDeal) return;
    const controller = new AbortController();

    async function loadGameDetails() {
      setLoading(true);
      setError('');
      try {
        const res = await fetch(
          `https://www.cheapshark.com/api/1.0/games?id=${selectedDeal.gameID}`,
          { signal: controller.signal }
        );
        if (!res.ok) throw new Error('Не удалось загрузить историю цен');
        const data = await res.json();
        setDetails(data);
      } catch (err) {
        if (err.name !== 'AbortError') setError(err.message);
      } finally {
        setLoading(false);
      }
    }

    loadGameDetails();
    return () => controller.abort();
  }, [selectedDeal]);

  if (!selectedDeal) return null;

  const cheapestEver = details?.cheapestPriceEver;
  const bestCurrentPrice = details?.deals?.[0] ? Number(details.deals[0].price) : null;
  const isHistoricalLow =
    cheapestEver && bestCurrentPrice !== null && bestCurrentPrice <= Number(cheapestEver.price);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <div className="game-cell">
            <img src={selectedDeal.thumb} alt={selectedDeal.title} className="game-thumb" />
            <div>
              <h3>{details?.info?.title || selectedDeal.title}</h3>
              <span className="hint">Сравнение предложений по всем магазинам</span>
            </div>
          </div>
          <button className="close-btn" onClick={onClose}>✕</button>
        </div>

        {loading && <p className="loading">Загружаем цены из других магазинов...</p>}
        {error && <p className="error-banner">{error}</p>}

        {details && !loading && (
          <>
            <div className={`history-banner ${isHistoricalLow ? 'best-ever' : ''}`}>
              <div>
                <span>Исторический минимум цены: </span>
                <strong>{formatPrice(cheapestEver?.price)}</strong>
                <span> ({formatUnixDate(cheapestEver?.date)})</span>
              </div>
              {isHistoricalLow && <span className="badge badge-hot">Сейчас рекордный минимум!</span>}
            </div>

            <div className="offers-list">
              {details.deals.map((offer) => {
                const store = storesMap[offer.storeID];
                return (
                  <div key={offer.dealID} className="offer-row">
                    <div className="store-cell">
                      {store?.images?.icon && (
                        <img
                          src={getStoreIconUrl(store.images.icon)}
                          alt={store.storeName}
                          className="store-icon"
                        />
                      )}
                      <span>{store?.storeName || `Store #${offer.storeID}`}</span>
                    </div>

                    <div className="offer-prices">
                      <span className="badge">-{Math.round(Number(offer.savings))}%</span>
                      <span className="old-price">{formatPrice(offer.retailPrice)}</span>
                      <strong>{formatPrice(offer.price)}</strong>
                      <a
                        href={getDealRedirectUrl(offer.dealID)}
                        target="_blank"
                        rel="noreferrer"
                        className="btn-link"
                      >
                        Перейти ↗
                      </a>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}