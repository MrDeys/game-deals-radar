import { useRef, useState } from 'react';
import {
  formatPrice,
  formatUnixDate,
  getDealRedirectUrl,
  getGameCoverUrl,
  getStoreIconUrl,
} from '../utils/formatters';

function PaginationControls({ pageNumber, hasNextPage, onPageChange }) {
  return (
    <div className="pagination">
      <button disabled={pageNumber === 0} onClick={() => onPageChange(pageNumber - 1)}>
        ← Назад
      </button>
      <span className="page-indicator">Стр. {pageNumber + 1}</span>
      <button disabled={!hasNextPage} onClick={() => onPageChange(pageNumber + 1)}>
        Вперёд →
      </button>
    </div>
  );
}

export default function DealsCatalog({
  deals,
  storesMap,
  currency,
  usdToRub,
  onToggleCurrency,
  sortBy,
  sortDesc,
  onSortColumn,
  pageNumber,
  pageSize,
  onPageChange,
  onSelectDeal,
}) {
  const [viewMode, setViewMode] = useState('table');
  const topRef = useRef(null);
  const hasNextPage = deals.length === pageSize;

  const handleBottomPageChange = (newPage) => {
    onPageChange(newPage);
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const getSortArrow = (col) => {
    if (sortBy !== col) return '↕';
    if (col === 'Price') return sortDesc === 0 ? '▲' : '▼';
    return sortDesc === 0 ? '▼' : '▲';
  };

  const handleImgError = (deal) => (e) => {
    if (deal.thumb && e.currentTarget.src !== deal.thumb) {
      e.currentTarget.src = deal.thumb;
    }
  };

  return (
    <div className="card" ref={topRef}>
      <div className="catalog-header">
        <div className="catalog-header-left">
          <div className="segmented">
            <button
              className={viewMode === 'table' ? 'active' : ''}
              onClick={() => setViewMode('table')}
            >
              Таблица
            </button>
            <button
              className={viewMode === 'grid' ? 'active' : ''}
              onClick={() => setViewMode('grid')}
            >
              Витрина
            </button>
            <button type="button" onClick={onToggleCurrency}>
              Валюта: {currency === 'RUB' ? '₽' : '$'}
            </button>
          </div>
        </div>
          <div className="hint" style={{ fontSize: '0.9rem' }}>
            Цены могут различаться в зависимости от региона
          </div>
        <PaginationControls
          pageNumber={pageNumber}
          hasNextPage={hasNextPage}
          onPageChange={onPageChange}
        />
      </div>

      {viewMode === 'grid' && deals.length > 0 && (
        <div className="showcase-sort-bar">
          <span className="hint">Сортировка:</span>
          <div className="segmented">
            <button
              type="button"
              className={sortBy === 'Savings' ? 'active' : ''}
              onClick={() => onSortColumn('Savings')}
            >
              Скидка {getSortArrow('Savings')}
            </button>
            <button
              type="button"
              className={sortBy === 'Price' ? 'active' : ''}
              onClick={() => onSortColumn('Price')}
            >
              Цена {getSortArrow('Price')}
            </button>
            <button
              type="button"
              className={sortBy === 'Metacritic' ? 'active' : ''}
              onClick={() => onSortColumn('Metacritic')}
            >
              Metacritic {getSortArrow('Metacritic')}
            </button>
          </div>
        </div>
      )}

      {!deals.length ? (
        <p className="muted empty-state">
          Ничего не найдено. Попробуйте увеличить цену или сбросить фильтр магазина.
        </p>
      ) : viewMode === 'table' ? (
        <div className="table-wrap">
          <table className="deals-table">
            <thead>
              <tr>
                <th>Игра</th>
                <th>Магазин</th>
                <th>
                  <button
                    type="button"
                    className={`sort-th ${sortBy === 'Savings' ? 'active' : ''}`}
                    onClick={() => onSortColumn('Savings')}
                  >
                    Скидка <span>{getSortArrow('Savings')}</span>
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className={`sort-th ${sortBy === 'Price' ? 'active' : ''}`}
                    onClick={() => onSortColumn('Price')}
                  >
                    Цена <span>{getSortArrow('Price')}</span>
                  </button>
                </th>
                <th>
                  <button
                    type="button"
                    className={`sort-th ${sortBy === 'Metacritic' ? 'active' : ''}`}
                    onClick={() => onSortColumn('Metacritic')}
                  >
                    Metacritic <span>{getSortArrow('Metacritic')}</span>
                  </button>
                </th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {deals.map((deal) => {
                const store = storesMap[deal.storeID];
                const savings = Math.round(Number(deal.savings));
                const mc = Number(deal.metacriticScore);

                return (
                  <tr
                    key={deal.dealID}
                    className="clickable-row"
                    onClick={() => onSelectDeal(deal)}
                  >
                    <td>
                      <div className="game-cell">
                        <img
                          src={getGameCoverUrl(deal)}
                          onError={handleImgError(deal)}
                          alt={deal.title}
                          loading="lazy"
                          decoding="async"
                          className="game-thumb"
                        />
                        <div>
                          <div className="game-title">{deal.title}</div>
                          <div className="game-meta">
                            Релиз: {formatUnixDate(deal.releaseDate)}
                            {deal.steamRatingPercent > 0
                              ? ` • Steam: ${deal.steamRatingPercent}%`
                              : ''}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td>
                      <div className="store-cell">
                        {store?.images?.icon && (
                          <img
                            src={getStoreIconUrl(store.images.icon)}
                            alt={store.storeName}
                            loading="lazy"
                            className="store-icon"
                          />
                        )}
                        <span>{store?.storeName || `Store #${deal.storeID}`}</span>
                      </div>
                    </td>

                    <td>
                      <div className="savings-cell">
                        <span className={`badge ${savings >= 75 ? 'badge-hot' : ''}`}>
                          -{savings}%
                        </span>
                        <svg viewBox="0 0 64 6" className="mini-bar">
                          <rect x="0" y="0" width="64" height="6" rx="3" fill="#1e293b" />
                          <rect
                            x="0"
                            y="0"
                            width={Math.max((savings / 100) * 64, 4)}
                            height="6"
                            rx="3"
                            fill={savings >= 75 ? '#34d399' : '#38bdf8'}
                          />
                        </svg>
                      </div>
                    </td>

                    <td>
                      <div className="price-cell">
                        <strong className="price-now">
                          {formatPrice(deal.salePrice, currency, usdToRub)}
                        </strong>
                        <span className="old-price">
                          {formatPrice(deal.normalPrice, currency, usdToRub)}
                        </span>
                      </div>
                    </td>

                    <td>
                      {mc > 0 ? (
                        <span className={`mc-score ${mc >= 75 ? 'mc-high' : ''}`}>
                          {mc}
                        </span>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>

                    <td onClick={(e) => e.stopPropagation()}>
                      <div className="actions-cell">
                        <button
                          className="btn-secondary"
                          onClick={() => onSelectDeal(deal)}
                        >
                          Детали
                        </button>
                        <a
                          href={getDealRedirectUrl(deal.dealID)}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-primary-link"
                        >
                          Купить ↗
                        </a>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="showcase-grid">
          {deals.map((deal) => {
            const store = storesMap[deal.storeID];
            const savings = Math.round(Number(deal.savings));
            const mc = Number(deal.metacriticScore);

            return (
              <article
                key={deal.dealID}
                className="showcase-card"
                onClick={() => onSelectDeal(deal)}
              >
                <div className="showcase-cover-wrap">
                  <img
                    src={getGameCoverUrl(deal)}
                    onError={handleImgError(deal)}
                    alt={deal.title}
                    loading="lazy"
                    decoding="async"
                    className="showcase-cover"
                  />
                  <span className={`showcase-badge ${savings >= 75 ? 'badge-hot' : ''}`}>
                    -{savings}%
                  </span>
                  {mc > 0 && (
                    <span className={`showcase-mc ${mc >= 75 ? 'mc-high' : ''}`}>
                      MC {mc}
                    </span>
                  )}
                </div>

                <div className="showcase-body">
                  <h3 className="showcase-title" title={deal.title}>
                    {deal.title}
                  </h3>

                  <div className="showcase-footer">
                    <div className="store-cell">
                      {store?.images?.icon && (
                        <img
                          src={getStoreIconUrl(store.images.icon)}
                          alt={store.storeName}
                          loading="lazy"
                          className="store-icon"
                        />
                      )}
                      <span className="hint">{store?.storeName}</span>
                    </div>

                    <div className="showcase-prices">
                      <span className="old-price">
                        {formatPrice(deal.normalPrice, currency, usdToRub)}
                      </span>
                      <strong className="price-now">
                        {formatPrice(deal.salePrice, currency, usdToRub)}
                      </strong>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {deals.length > 0 && (
        <div className="table-footer">
          <PaginationControls
            pageNumber={pageNumber}
            hasNextPage={hasNextPage}
            onPageChange={handleBottomPageChange}
          />
        </div>
      )}
    </div>
  );
}