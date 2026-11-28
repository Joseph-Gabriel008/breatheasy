import { useMemo, useState } from 'react';
import hacks from '../data/hacks.json';
import { useDebounce } from '../hooks/useDebounce.js';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { Icon } from './Icon.jsx';

const categories = [
  'all',
  'ventilation',
  'cooking',
  'cleaning',
  'filtration',
  'plants',
  'DIY',
  'saved',
];
const myths = [
  {
    myth: 'Indoor plants alone can clean a smoggy room.',
    fact: 'Plants are a minor aid at best. Use source control, ventilation timing, and effective filtration first.',
  },
  {
    myth: 'Opening windows always improves indoor air.',
    fact: 'Ventilate only when outdoor PM2.5 is lower. During severe smog, keep windows closed and filter the air.',
  },
  {
    myth: 'An air purifier removes every pollutant and smell.',
    fact: 'Particle filters help with PM2.5 and PM10. Activated carbon can help with some gases and odors.',
  },
];

/**
 * Searchable indoor-air hacks library with persistent bookmarks and checklist actions.
 * @param {{onAdd:Function,t:Function,onNotify?:Function}} props
 * @returns {JSX.Element}
 */
export function HacksLibrary({ onAdd, t, onNotify }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [expanded, setExpanded] = useState(false);
  const [added, setAdded] = useState(new Set());
  const [savedHackIds, setSavedHackIds] = useLocalStorage('breatheeasy-saved-hacks', []);
  const saved = useMemo(
    () => new Set(Array.isArray(savedHackIds) ? savedHackIds : []),
    [savedHackIds],
  );
  const debouncedQuery = useDebounce(query, 400);

  const filtered = useMemo(() => {
    const search = debouncedQuery.trim().toLowerCase();
    return hacks.filter((hack) => {
      const matchesCategory =
        category === 'all' ||
        category === 'saved' ||
        hack.category.toLowerCase() === category.toLowerCase();
      const matchesSaved = category !== 'saved' || saved.has(hack.id);
      const matchesSearch =
        !search || `${hack.title} ${hack.description} ${hack.why}`.toLowerCase().includes(search);
      return matchesCategory && matchesSaved && matchesSearch;
    });
  }, [category, debouncedQuery, saved]);

  const visible = expanded ? filtered : filtered.slice(0, 9);

  const addHack = (hack) => {
    if (added.has(hack.id)) return;
    onAdd({ id: `hack-${hack.id}`, label: hack.title, completed: false });
    setAdded((current) => new Set([...current, hack.id]));
    onNotify?.(hack.title, 'success');
  };

  const toggleSaved = (hack) => {
    const isSaved = saved.has(hack.id);
    setSavedHackIds((current) => {
      const currentIds = Array.isArray(current) ? current : [];
      if (isSaved) return currentIds.filter((id) => id !== hack.id);
      return currentIds.includes(hack.id) ? currentIds : [...currentIds, hack.id];
    });
    onNotify?.(hack.title, isSaved ? 'info' : 'success');
  };

  return (
    <div className="feature-stack">
      <div className="library-toolbar">
        <label className="search-field">
          <Icon name="search" size={18} />
          <span className="sr-only">{t('hacks.searchLabel')}</span>
          <input
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t('hacks.search')}
            type="search"
            value={query}
          />
        </label>
        <span aria-live="polite" className="result-count">
          {filtered.length} {t('hacks.results')}
        </span>
      </div>
      <div aria-label={t('hacks.filter')} className="filter-chips" role="group">
        {categories.map((item) => (
          <button
            aria-pressed={category === item}
            className={category === item ? 'is-active' : ''}
            key={item}
            onClick={() => {
              setCategory(item);
              setExpanded(false);
            }}
            type="button"
          >
            {item === 'all'
              ? t('hacks.all')
              : item === 'saved'
                ? t('hacks.saved')
                : t(`hacks.category.${item.toLowerCase()}`)}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty-state">
          <p>
            {category === 'saved' && saved.size === 0 ? t('hacks.noSaved') : t('hacks.noResults')}
          </p>
        </div>
      ) : (
        <div className="hack-grid">
          {visible.map((hack) => (
            <article className="hack-card" key={hack.id}>
              <div className="hack-card-top">
                <span className="category-label">
                  {t(`hacks.category.${hack.category.toLowerCase()}`)}
                </span>
                <span className="impact-label">{t(`hacks.impact.${hack.impact}`)}</span>
                <button
                  aria-label={saved.has(hack.id) ? t('hacks.saved') : t('hacks.save')}
                  aria-pressed={saved.has(hack.id)}
                  className="bookmark-button"
                  onClick={() => toggleSaved(hack)}
                  type="button"
                >
                  <Icon name="bookmark" size={16} />
                </button>
              </div>
              <h3>{hack.title}</h3>
              <p>{hack.description}</p>
              <div className="hack-why">
                <strong>{t('hacks.why')}</strong>
                {hack.why}
              </div>
              <div className="hack-meta">
                <span>{t(`hacks.cost.${hack.cost}`)}</span>
                <span>
                  {hack.effort} {t('hacks.effort')}
                </span>
              </div>
              {hack.safety && (
                <p className="safety-note">
                  <Icon name="alert" size={14} />
                  {hack.safety}
                </p>
              )}
              <button
                className="button button-secondary button-small"
                disabled={added.has(hack.id)}
                onClick={() => addHack(hack)}
                type="button"
              >
                <Icon name={added.has(hack.id) ? 'check' : 'plus'} size={16} />
                {added.has(hack.id) ? t('hacks.added') : t('hacks.add')}
              </button>
            </article>
          ))}
        </div>
      )}
      {filtered.length > 9 && (
        <button
          className="button button-secondary load-more"
          onClick={() => setExpanded((value) => !value)}
          type="button"
        >
          {expanded ? t('hacks.showLess') : t('hacks.showMore', { count: filtered.length - 9 })}
        </button>
      )}

      <section className="myth-section">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">{t('hacks.mythEyebrow')}</span>
            <h3>{t('hacks.mythTitle')}</h3>
          </div>
          <Icon name="shield" size={23} />
        </div>
        <div className="myth-grid">
          {myths.map((item) => (
            <article key={item.myth}>
              <span className="myth-label">{t('hacks.myth')}</span>
              <p>{item.myth}</p>
              <span className="fact-label">{t('hacks.fact')}</span>
              <p>{item.fact}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="diy-guide">
        <div className="card-icon">
          <Icon name="wind" size={23} />
        </div>
        <div>
          <span className="eyebrow">{t('hacks.diyEyebrow')}</span>
          <h3>{t('hacks.diyTitle')}</h3>
          <ol>
            <li>{t('hacks.diyStep1')}</li>
            <li>{t('hacks.diyStep2')}</li>
            <li>{t('hacks.diyStep3')}</li>
            <li>{t('hacks.diyStep4')}</li>
          </ol>
          <p className="safety-note">
            <Icon name="alert" size={16} />
            {t('hacks.diySafety')}
          </p>
        </div>
      </section>
    </div>
  );
}
