import { useEffect, useState } from 'react';
import DealsScatterChart from './components/DealsScatterChart';
import DealsTable from './components/DealsTable';
import GameComparisonModal from './components/GameComparisonModal';
import './App.css';

const PAGE_SIZE = 24;

export default function App() {
  // 1. Нормализованный словарь магазинов: { "1": { storeName: "Steam", ... } }
  const [storesMap, setStoresMap] = useState({});
  const [activeStores, setActiveStores] = useState([]);

  // 2. Фильтры (управляются пользователем и уходят в API)
  const [searchInput, setSearchInput] = useState('');
  const [debouncedTitle, setDebouncedTitle] = useState('');
  const [storeId, setStoreId] = useState('');
  const [upperPrice, setUpperPrice] = useState(20);
  const [metacritic, setMetacritic] = useState(0);
  const [sortBy, setSortBy] = useState('Deal Rating');
  const [pageNumber, setPageNumber] = useState(0);

  // 3. Данные сделок и состояния интерфейса
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDeal, setSelectedDeal] = useState(null);

  // Загружаем справочник магазинов 1 раз и преобразуем массив в словарь (нормализация)
  useEffect(() => {
    async function loadStores() {
      try {
        const res = await fetch('https://www.cheapshark.com/api/1.0/stores');
        if (!res.ok) throw new Error('Ошибка загрузки словаря магазинов');
        const list = await res.json();

        const map = {};
        const active = [];

        for (const store of list) {
          map[store.storeID] = store;
          if (store.isActive === 1) {
            active.push(store);
          }
        }

        setStoresMap(map);
        setActiveStores(active);
      } catch (err) {
        console.error(err);
      }
    }

    loadStores();
  }, []);

  // Debounce для поиска: ждем 400 мс после последнего нажатия клавиши
  useEffect(() => {
    const timerId = setTimeout(() => {
      setDebouncedTitle(searchInput.trim());
      setPageNumber(0);
    }, 400);

    return () => clearTimeout(timerId);
  }, [searchInput]);

  // Загружаем сделки с сервера при изменении фильтров или страницы
  useEffect(() => {
    const controller = new AbortController();

    async function loadDeals() {
      setLoading(true);
      setError('');

      try {
        const params = new URLSearchParams({
          onSale: '1',
          pageSize: String(PAGE_SIZE),
          pageNumber: String(pageNumber),
          sortBy,
          upperPrice: String(upperPrice),
        });

        if (storeId) params.set('storeID', storeId);
        if (Number(metacritic) > 0) params.set('metacritic', String(metacritic));
        if (debouncedTitle) params.set('title', debouncedTitle);

        const res = await fetch(
          `https://www.cheapshark.com/api/1.0/deals?${params.toString()}`,
          { signal: controller.signal }
        );

        if (!res.ok) throw new Error('Не удалось загрузить скидки с сервера CheapShark');
        const data = await res.json();
        setDeals(data);
      } catch (err) {
        if (err.name !== 'AbortError') {
          setError(err.message);
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    }

    loadDeals();
    return () => controller.abort();
  }, [debouncedTitle, storeId, upperPrice, metacritic, sortBy, pageNumber]);

  const handleFilterChange = (setter) => (value) => {
    setter(value);
    setPageNumber(0);
  };

  return (
    <div className="container">
      <header className="topbar">
        <div>
          <h1>GameDeals Radar</h1>
          <p className="subtitle">
            Монитор скидок Steam, Epic, GOG и еще {activeStores.length || '20+'} магазинов (CheapShark API)
          </p>
        </div>
        <div className="stats-pill">
          Словарь магазинов: <strong>{Object.keys(storesMap).length}</strong>
        </div>
      </header>

      <section className="card filters-panel">
        <div className="filter-group search-box">
          <label>Поиск игры (с задержкой 400 мс)</label>
          <input
            type="text"
            placeholder="Например: Witcher, Batman, Hades..."
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label>Магазин</label>
          <select
            value={storeId}
            onChange={(e) => handleFilterChange(setStoreId)(e.target.value)}
          >
            <option value="">Все магазины</option>
            {activeStores.map((s) => (
              <option key={s.storeID} value={s.storeID}>
                {s.storeName}
              </option>
            ))}
          </select>
        </div>

        <div className="filter-group">
          <label>Макс. цена: ${upperPrice}</label>
          <input
            type="range"
            min="1"
            max="50"
            value={upperPrice}
            onChange={(e) => handleFilterChange(setUpperPrice)(Number(e.target.value))}
          />
        </div>

        <div className="filter-group">
          <label>Мин. Metacritic</label>
          <select
            value={metacritic}
            onChange={(e) => handleFilterChange(setMetacritic)(Number(e.target.value))}
          >
            <option value={0}>Любой</option>
            <option value={60}>От 60</option>
            <option value={75}>От 75 (Хорошие)</option>
            <option value={85}>От 85 (Шедевры)</option>
          </select>
        </div>

        <div className="filter-group">
          <label>Сортировка (API)</label>
          <select
            value={sortBy}
            onChange={(e) => handleFilterChange(setSortBy)(e.target.value)}
          >
            <option value="Deal Rating">Рейтинг сделки</option>
            <option value="Savings">Макс. скидка %</option>
            <option value="Price">Сначала дешевле</option>
            <option value="Metacritic">По Metacritic</option>
            <option value="recent">Свежие скидки</option>
          </select>
        </div>
      </section>

      {error && <div className="error-banner">{error}</div>}
      {loading && <div className="loading">Загружаем актуальные скидки...</div>}

      <DealsScatterChart
        deals={deals}
        storesMap={storesMap}
        onSelectDeal={setSelectedDeal}
      />

      <DealsTable
        deals={deals}
        storesMap={storesMap}
        pageNumber={pageNumber}
        pageSize={PAGE_SIZE}
        onPageChange={setPageNumber}
        onSelectDeal={setSelectedDeal}
      />

      <GameComparisonModal
        selectedDeal={selectedDeal}
        storesMap={storesMap}
        onClose={() => setSelectedDeal(null)}
      />
    </div>
  );
}