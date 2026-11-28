import { useState } from 'react';
import { formatPrice } from '../utils/formatters';

export default function DealsScatterChart({ deals, storesMap, onSelectDeal }) {
  const [yMetric, setYMetric] = useState('savings'); // 'savings' | 'metacritic'
  const [hoveredId, setHoveredId] = useState(null);

  if (!deals.length) {
    return (
      <div className="card">
        <h2>Карта выгоды (SVG)</h2>
        <p className="muted">Нет игр по текущим фильтрам для построения графика.</p>
      </div>
    );
  }

  const width = 760;
  const height = 270;
  const padLeft = 48;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 38;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxPrice = Math.ceil(Math.max(...deals.map((d) => Number(d.salePrice)), 5));

  const getX = (price) => padLeft + (Number(price) / maxPrice) * innerW;
  const getY = (val) => padTop + innerH - (Math.min(Math.max(val, 0), 100) / 100) * innerH;

  const getDotColor = (deal) => {
    const score = Number(deal.metacriticScore);
    if (score >= 75) return '#10b981'; // зеленый — высокий рейтинг
    if (score >= 50) return '#3b82f6'; // синий — средний рейтинг
    return '#94a3b8'; // серый — нет оценки или низкая
  };

  const hoveredDeal = deals.find((d) => d.dealID === hoveredId);
  const hoveredStore = hoveredDeal ? storesMap[hoveredDeal.storeID]?.storeName : '';

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2>Карта выгоды: Цена vs {yMetric === 'savings' ? 'Скидка %' : 'Metacritic'}</h2>
          <p className="hint">
            {hoveredDeal
              ? `${hoveredDeal.title} (${hoveredStore}) — ${formatPrice(hoveredDeal.salePrice)}, скидка ${Math.round(hoveredDeal.savings)}%, Metacritic: ${hoveredDeal.metacriticScore || 'н/д'}`
              : 'Наведите на точку для деталей или кликните, чтобы сравнить цены'}
          </p>
        </div>

        <div className="segmented">
          <button
            className={yMetric === 'savings' ? 'active' : ''}
            onClick={() => setYMetric('savings')}
          >
            Ось Y: Скидка %
          </button>
          <button
            className={yMetric === 'metacritic' ? 'active' : ''}
            onClick={() => setYMetric('metacritic')}
          >
            Ось Y: Metacritic
          </button>
        </div>
      </div>

      <svg viewBox={`0 0 ${width} ${height}`} className="scatter-svg">
        {/* Горизонтальная сетка 0..100 */}
        {[0, 25, 50, 75, 100].map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="#e2e8f0" strokeDasharray="4 4" />
              <text x={padLeft - 8} y={y + 4} textAnchor="end" fontSize="11" fill="#64748b">
                {tick}{yMetric === 'savings' ? '%' : ''}
              </text>
            </g>
          );
        })}

        {/* Вертикальная сетка по цене */}
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const priceTick = maxPrice * ratio;
          const x = getX(priceTick);
          return (
            <g key={ratio}>
              <line x1={x} y1={padTop} x2={x} y2={height - padBottom} stroke="#f1f5f9" />
              <text x={x} y={height - 14} textAnchor="middle" fontSize="11" fill="#64748b">
                ${priceTick.toFixed(0)}
              </text>
            </g>
          );
        })}

        {/* Точки игр */}
        {deals.map((deal) => {
          const yValue = yMetric === 'savings' ? Number(deal.savings) : Number(deal.metacriticScore);
          const cx = getX(deal.salePrice);
          const cy = getY(yValue);
          const isHovered = hoveredId === deal.dealID;

          return (
            <circle
              key={deal.dealID}
              cx={cx}
              cy={cy}
              r={isHovered ? 9 : 6}
              fill={getDotColor(deal)}
              fillOpacity={isHovered ? 1 : 0.8}
              stroke="#ffffff"
              strokeWidth={isHovered ? 2.5 : 1.5}
              style={{ cursor: 'pointer', transition: 'r 0.15s ease' }}
              onMouseEnter={() => setHoveredId(deal.dealID)}
              onMouseLeave={() => setHoveredId(null)}
              onClick={() => onSelectDeal(deal)}
            />
          );
        })}
      </svg>

      <div className="legend">
        <span><i className="dot green" /> Metacritic 75+</span>
        <span><i className="dot blue" /> Metacritic 50–74</span>
        <span><i className="dot gray" /> Без оценки / &lt;50</span>
      </div>
    </div>
  );
}