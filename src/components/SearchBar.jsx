import { useEffect, useId, useMemo, useState } from 'react';
import { searchCities } from '../services/airQualityService.js';
import { useDebounce } from '../hooks/useDebounce.js';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { Icon } from './Icon.jsx';

const POPULAR_CITIES = [
  { id: 'new-delhi', name: 'New Delhi', admin1: 'Delhi', country: 'India', latitude: 28.6139, longitude: 77.209 },
  { id: 'mumbai', name: 'Mumbai', admin1: 'Maharashtra', country: 'India', latitude: 19.076, longitude: 72.8777 },
  { id: 'chennai', name: 'Chennai', admin1: 'Tamil Nadu', country: 'India', latitude: 13.0827, longitude: 80.2707 },
  { id: 'bengaluru', name: 'Bengaluru', admin1: 'Karnataka', country: 'India', latitude: 12.9716, longitude: 77.5946 },
  { id: 'kolkata', name: 'Kolkata', admin1: 'West Bengal', country: 'India', latitude: 22.5726, longitude: 88.3639 },
];

function cityLabel(city) {
  return [city.name, city.admin1, city.country].filter(Boolean).join(', ');
}

/**
 * Debounced city search with keyboard navigation and geolocation fallback.
 * @param {{onSelect:Function,onLocate:Function,locating:boolean,t:Function}} props
 * @returns {JSX.Element}
 */
export function SearchBar({ onSelect, onLocate, locating, t }) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recentCities, setRecentCities] = useLocalStorage('breatheeasy-recent-cities', []);
  const debouncedQuery = useDebounce(query, 400);
  const recent = Array.isArray(recentCities) ? recentCities.slice(0, 4) : [];
  const listId = useId();

  useEffect(() => {
    if (debouncedQuery.trim().length < 2) {
      setResults([]);
      setLoading(false);
      return undefined;
    }
    const controller = new AbortController();
    setLoading(true);
    setError('');
    searchCities(debouncedQuery, controller.signal)
      .then((items) => {
        setResults(items);
        setOpen(true);
        setActiveIndex(-1);
        if (!items.length) setError(t('search.noResults'));
      })
      .catch((requestError) => {
        if (requestError.name === 'AbortError') return;
        setError(t('search.error'));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [debouncedQuery, t]);

  const options = useMemo(
    () =>
      results.map((result) => ({
        ...result,
        label: cityLabel(result),
      })),
    [results],
  );

  const select = (result) => {
    const selected = { ...result, label: cityLabel(result) };
    onSelect(selected);
    setQuery(selected.label);
    setOpen(false);
    setActiveIndex(-1);
    setRecentCities((current) => {
      const items = Array.isArray(current) ? current : [];
      return [selected, ...items.filter((city) => city.id !== selected.id)].slice(0, 4);
    });
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown' && options.length) {
      event.preventDefault();
      setOpen(true);
      setActiveIndex((index) => (index + 1) % options.length);
    } else if (event.key === 'ArrowUp' && options.length) {
      event.preventDefault();
      setActiveIndex((index) => (index <= 0 ? options.length - 1 : index - 1));
    } else if (event.key === 'Enter' && open && activeIndex >= 0) {
      event.preventDefault();
      select(options[activeIndex]);
    } else if (event.key === 'Escape') {
      setOpen(false);
    }
  };

  return (
    <div className="search-shell" aria-busy={loading || locating}>
      <div className="search-row">
        <div className="search-input-wrap">
          <Icon name="search" size={20} />
          <input
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded={open}
            aria-label={t('search.label')}
            autoComplete="off"
            id="city-search"
            maxLength={80}
            onChange={(event) => {
              setQuery(event.target.value);
              setOpen(true);
            }}
            onFocus={() => setOpen(true)}
            onKeyDown={handleKeyDown}
            placeholder={t('search.placeholder')}
            role="combobox"
            type="search"
            value={query}
          />
          {loading && <span className="search-spinner" aria-hidden="true" />}
        </div>
        <button className="button button-location" onClick={onLocate} type="button">
          <Icon name="pin" size={18} />
          <span>{locating ? t('search.locating') : t('search.location')}</span>
        </button>
      </div>
      {query.trim().length < 2 && (
        <div className="city-shortcuts">
          {recent.length > 0 && (
            <div className="city-shortcut-group" role="group" aria-label={t('search.recent')}>
              <span>{t('search.recent')}</span>
              <div className="city-chip-row">
                {recent.map((city) => (
                  <button className="city-chip" key={city.id} onClick={() => select(city)} type="button">
                    <Icon name="clock" size={14} />
                    {city.name}
                  </button>
                ))}
                <button
                  aria-label={t('search.clearRecent')}
                  className="city-chip city-chip-clear"
                  onClick={() => setRecentCities([])}
                  type="button"
                >
                  <Icon name="close" size={14} />
                </button>
              </div>
            </div>
          )}
          <div className="city-shortcut-group" role="group" aria-label={t('search.popular')}>
            <span>{t('search.popular')}</span>
            <div className="city-chip-row">
              {POPULAR_CITIES.map((city) => (
                <button className="city-chip" key={city.id} onClick={() => select(city)} type="button">
                  <Icon name="pin" size={14} />
                  {city.name}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
      {open && options.length > 0 && (
        <ul className="search-results" id={listId} role="listbox">
          {options.map((option, index) => (
            <li key={option.id} role="presentation">
              <button
                aria-selected={activeIndex === index}
                className={activeIndex === index ? 'is-active' : ''}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => select(option)}
                onMouseEnter={() => setActiveIndex(index)}
                role="option"
                type="button"
              >
                <Icon name="pin" size={17} />
                <span>{option.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <p className="field-message" aria-live="polite">
        {error}
      </p>
    </div>
  );
}
