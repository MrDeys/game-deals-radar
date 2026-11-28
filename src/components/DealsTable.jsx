import { formatPrice, formatUnixDate, getDealRedirectUrl, getStoreIconUrl } from '../utils/formatters';

export default function DealsTable({
  deals,
  storesMap,
  pageNumber,
  pageSize,
  onPageChange,
  onSelectDeal,
}) {
  const hasNextPage = deals.length === pageSize;

  return (
    <div className="card">
      <div className="card-header">
        <h2>Найденные скидки ({deals.length})</h2>
        <div className="pagination">
          <button
            disabled={pageNumber === 0}
            onClick={() => onPageChange(pageNumber - 1)}
          >
            ← Назад
          </button>
          <span>Стр. {pageNumber + 1}</span>
          <button
            disabled={!hasNextPage}
            onClick={() => onPageChange(pageNumber + 1)}
          >
            Вперёд →
          </button>
        </div>
      </div>

      {!deals.length ? (
        <p className="muted">Ничего не найдено. Попробуйте увеличить максимальную цену или сбросить фильтр.</p>
      ) : (
        <div className="table-wrap">
          <table className="deals-table">
            <thead>
              <tr>
                <th>Игра</th>
                <th>Магазин</th>
                <th>Скидка</th>
                <th>Цена</th>
                <th>Metacritic</th>
                <th>Действия</th>
              </tr>
            </thead>
            <tbody>
              {deals.map((deal) => {
                // Нормализация: достаем объект магазина по ID из словаря
                const store = storesMap[deal.storeID];
                const savings = Math.round(Number(deal.savings));

                return (
                  <tr key={deal.dealID}>
                    <td>
                      <div className="game-cell">
                        <img src={deal.thumb} alt={deal.title} className="game-thumb" />
                        <div>
                          <div className="game-title">{deal.title}</div>
                          <div className="game-meta">
                            Релиз: {formatUnixDate(deal.releaseDate)}
                            {deal.steamRatingText ? ` • Steam: ${deal.steamRatingPercent}%` : ''}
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
                            className="store-icon"
                          />
                        )}
                        <span>{store?.storeName || `Store #${deal.storeID}`}</span>
                      </div>
                    </td>

                    <td>
                      <span className={`badge ${savings >= 75 ? 'badge-hot' : ''}`}>
                        -{savings}%
                      </span>
                    </td>

                    <td>
                      <div className="price-cell">
                        <strong>{formatPrice(deal.salePrice)}</strong>
                        <span className="old-price">{formatPrice(deal.normalPrice)}</span>
                      </div>
                    </td>

                    <td>
                      {Number(deal.metacriticScore) > 0 ? (
                        <span className="mc-score">{deal.metacriticScore}</span>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>

                    <td>
                      <div className="actions-cell">
                        <button className="btn-secondary" onClick={() => onSelectDeal(deal)}>
                          Сравнить
                        </button>
                        <a
                          href={getDealRedirectUrl(deal.dealID)}
                          target="_blank"
                          rel="noreferrer"
                          className="btn-link"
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
      )}
    </div>
  );
}