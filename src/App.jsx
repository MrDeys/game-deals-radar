import { useEffect, useRef, useState } from 'react';
import DealsCatalog from './components/DealsCatalog';
import GameComparisonModal from './components/GameComparisonModal';
import './App.css';

const PAGE_SIZE = 24;
const STORES_CACHE_KEY = 'cheapshark_stores_v1';
const RATE_CACHE_KEY = 'usd_rub_rate_v1';
const CACHE_TTL_MS = 12 * 60 * 60 * 1000;

export default function App() {
  const [storesMap, setStoresMap] = useState({});
  const [activeStores, setActiveStores] = useState([]);

  const [currency, setCurrency] = useState('RUB');
  const [usdToRub, setUsdToRub] = useState(100);

  const [searchInput, setSearchInput] = useState('');
  const [debouncedTitle, setDebouncedTitle] = useState('');
  const [priceInput, setPriceInput] = useState(20);
  const [debouncedPrice, setDebouncedPrice] = useState(20);
  const [metacriticInput, setMetacriticInput] = useState(0);
  const [debouncedMetacritic, setDebouncedMetacritic] = useState(0);

  const [storeId, setStoreId] = useState('');
  const [sortBy, setSortBy] = useState('Savings');
  const [sortDesc, setSortDesc] = useState(0);
  const [pageNumber, setPageNumber] = useState(0);

  const dealsCacheRef = useRef(new Map());
  const [deals, setDeals] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [selectedDeal, setSelectedDeal] = useState(null);

  useEffect(() => {
    try {
      const cachedRaw = localStorage.getItem(RATE_CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (Date.now() - cached.savedAt < CACHE_TTL_MS && Number(cached.rate) > 0) {
          setUsdToRub(cached.rate);
          return;
        }
      }
    } catch {
      localStorage.removeItem(RATE_CACHE_KEY);
    }

    async function loadRate() {
      try {
        const res = await fetch(
          'https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/usd.json'
        );
        if (!res.ok) return;
        const data = await res.json();
        const rubRate = data?.usd?.rub;
        if (Number(rubRate) > 0) {
          setUsdToRub(rubRate);
          localStorage.setItem(
            RATE_CACHE_KEY,
            JSON.stringify({ savedAt: Date.now(), rate: rubRate })
          );
        }
      } catch (err) {
        console.error(err);
      }
    }

    loadRate();
  }, []);

  useEffect(() => {
    const applyStoresList = (list) => {
      const map = {};
      const active = [];
      for (const store of list) {
        map[store.storeID] = store;
        if (store.isActive === 1) active.push(store);
      }
      setStoresMap(map);
      setActiveStores(active);
    };

    try {
      const cachedRaw = localStorage.getItem(STORES_CACHE_KEY);
      if (cachedRaw) {
        const cached = JSON.parse(cachedRaw);
        if (Date.now() - cached.savedAt < CACHE_TTL_MS && Array.isArray(cached.list)) {
          applyStoresList(cached.list);
          return;
        }
      }
    } catch {
      localStorage.removeItem(STORES_CACHE_KEY);
    }

    async function loadStores() {
      try {
        const res = await fetch('https://www.cheapshark.com/api/1.0/stores');
        if (!res.ok) throw new Error('Ошибка загрузки словаря магазинов');
        const list = await res.json();
        applyStoresList(list);
        localStorage.setItem(
          STORES_CACHE_KEY,
          JSON.stringify({ savedAt: Date.now(), list })
        );
      } catch (err) {
        console.error(err);
      }
    }

    loadStores();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedTitle(searchInput.trim());
      setPageNumber(0);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedPrice(priceInput);
      setPageNumber(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [priceInput]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedMetacritic(metacriticInput);
      setPageNumber(0);
    }, 300);
    return () => clearTimeout(timer);
  }, [metacriticInput]);

  useEffect(() => {
    const params = new URLSearchParams({
      onSale: '1',
      pageSize: String(PAGE_SIZE),
      pageNumber: String(pageNumber),
      sortBy,
      desc: String(sortDesc),
      upperPrice: String(debouncedPrice),
    });

    if (storeId) params.set('storeID', storeId);
    if (Number(debouncedMetacritic) > 0) params.set('metacritic', String(debouncedMetacritic));
    if (debouncedTitle) params.set('title', debouncedTitle);

    const queryKey = params.toString();

    if (dealsCacheRef.current.has(queryKey)) {
      setDeals(dealsCacheRef.current.get(queryKey));
      setLoading(false);
      setError('');
      return;
    }

    const controller = new AbortController();

    async function loadDeals() {
      setLoading(true);
      setError('');

      try {
        const res = await fetch(
          `https://www.cheapshark.com/api/1.0/deals?${queryKey}`,
          { signal: controller.signal }
        );

        if (res.status === 429) {
          throw new Error('Слишком частые запросы к CheapShark (429). Подождите 15 секунд.');
        }
        if (!res.ok) throw new Error('Не удалось загрузить скидки с CheapShark API');

        const data = await res.json();
        dealsCacheRef.current.set(queryKey, data);
        setDeals(data);
      } catch (err) {
        if (err.name !== 'AbortError') setError(err.message);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }

    loadDeals();
    return () => controller.abort();
  }, [debouncedTitle, debouncedPrice, debouncedMetacritic, storeId, sortBy, sortDesc, pageNumber]);

  const handleStoreChange = (value) => {
    setStoreId(value);
    setPageNumber(0);
  };

  const handleSortColumn = (columnKey) => {
    if (sortBy === columnKey) {
      setSortDesc((prev) => (prev === 0 ? 1 : 0));
    } else {
      setSortBy(columnKey);
      setSortDesc(0);
    }
    setPageNumber(0);
  };

  const priceLimitLabel =
    currency === 'RUB'
      ? `${Math.round(priceInput * usdToRub).toLocaleString('ru-RU')} ₽`
      : `$${priceInput}`;

  return (
    <div className="container">
      <section className="card filters-panel">
        <div className="filter-group search-box">
          <label>Поиск игры</label>
          <input
            type="text"
            placeholder="Во что сыграем сегодня?"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
          />
        </div>

        <div className="filter-group">
          <label>Магазин</label>
          <select
            value={storeId}
            onChange={(e) => handleStoreChange(e.target.value)}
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
          <label>Цена до: {priceLimitLabel}</label>
          <input
            type="range"
            min="1"
            max="50"
            value={priceInput}
            onChange={(e) => setPriceInput(Number(e.target.value))}
          />
        </div>

        <div className="filter-group">
          <label>
            Metacritic: {metacriticInput > 0 ? `от ${metacriticInput}` : 'Любая'}
          </label>
          <input
            type="range"
            min="0"
            max="95"
            step="5"
            value={metacriticInput}
            onChange={(e) => setMetacriticInput(Number(e.target.value))}
          />
        </div>
      </section>

      {error && <div className="error-banner">{error}</div>}
      {loading && <div className="loading">Загружаем актуальные скидки...</div>}

      <DealsCatalog
        deals={deals}
        storesMap={storesMap}
        currency={currency}
        usdToRub={usdToRub}
        onToggleCurrency={() => setCurrency((c) => (c === 'RUB' ? 'USD' : 'RUB'))}
        sortBy={sortBy}
        sortDesc={sortDesc}
        onSortColumn={handleSortColumn}
        pageNumber={pageNumber}
        pageSize={PAGE_SIZE}
        onPageChange={setPageNumber}
        onSelectDeal={setSelectedDeal}
      />

      <GameComparisonModal
        selectedDeal={selectedDeal}
        storesMap={storesMap}
        currency={currency}
        usdToRub={usdToRub}
        onClose={() => setSelectedDeal(null)}
      />
    </div>
  );
}