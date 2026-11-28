import { useEffect, useState } from 'react';
import { AQI_CATEGORIES, getAqiCategory } from '../utils/aqiCategories.js';
import { Icon } from './Icon.jsx';

const shortLabels = {
  good: 'Good',
  moderate: 'Moderate',
  'unhealthy-sensitive': 'Sensitive',
  unhealthy: 'Unhealthy',
  'very-unhealthy': 'Very high',
  hazardous: 'Hazardous',
};

const pollutants = [
  { key: 'pm25', label: 'PM2.5', unit: 'µg/m³' },
  { key: 'pm10', label: 'PM10', unit: 'µg/m³' },
  { key: 'no2', label: 'NO₂', unit: 'µg/m³' },
  { key: 'o3', label: 'O₃', unit: 'µg/m³' },
  { key: 'co', label: 'CO', unit: 'µg/m³' },
];

function formatValue(value) {
  return Number.isFinite(value) ? (value < 10 ? value.toFixed(1) : Math.round(value)) : '—';
}

/**
 * Display the current AQI and pollutant dashboard.
 * @param {{current:object,fetchedAt:string,isStale?:boolean,t:Function}} props
 * @returns {JSX.Element}
 */
export function AqiCard({ current, fetchedAt, isStale = false, t }) {
  const aqi = Number.isFinite(current.usAqi) ? Math.round(current.usAqi) : null;
  const category =
    aqi === null
      ? {
          label: t('aqi.unavailable'),
          meaning: t('aqi.unavailableHelp'),
          color: '#64748b',
          icon: 'alert',
        }
      : getAqiCategory(aqi);
  const progress = Math.min(100, ((aqi ?? 0) / 300) * 100);
  const [selectedKey, setSelectedKey] = useState(category.key);
  const selectedCategory = AQI_CATEGORIES.find((item) => item.key === selectedKey);
  const updated = fetchedAt
    ? new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' }).format(
        new Date(fetchedAt),
      )
    : '—';

  useEffect(() => setSelectedKey(category.key), [category.key]);

  return (
    <article className="aqi-card" style={{ '--aqi-color': category.color }}>
      <div className="aqi-main">
        <div className="aqi-gauge" aria-hidden="true">
          <svg viewBox="0 0 120 120">
            <circle className="gauge-track" cx="60" cy="60" fill="none" r="51" strokeWidth="10" />
            <circle
              className="gauge-value"
              cx="60"
              cy="60"
              fill="none"
              r="51"
              stroke={category.color}
              strokeDasharray={`${progress * 3.204} 320.4`}
              strokeLinecap="round"
              strokeWidth="10"
              transform="rotate(-90 60 60)"
            />
          </svg>
          <div>
            <strong>{aqi ?? '—'}</strong>
            <span>US AQI</span>
          </div>
        </div>
        <div className="aqi-summary">
          <span className="eyebrow">{t('aqi.current')}</span>
          <h2>
            <Icon name={category.icon || 'wind'} size={25} />
            {category.label}
          </h2>
          <p>{category.meaning}</p>
          <div className="aqi-meta">
            <span>
              <Icon name="clock" size={15} /> {t('aqi.updated')} {updated}
            </span>
            {isStale && <span className="stale-pill">{t('offline.cached')}</span>}
            <span className="aqi-source">
              <Icon name="globe" size={14} /> {t('aqi.source')}
            </span>
          </div>
        </div>
      </div>
      <div className="pollutant-grid" aria-label={t('aqi.pollutants')}>
        {pollutants.map((pollutant) => (
          <div className="pollutant" key={pollutant.key}>
            <span>{pollutant.label}</span>
            <strong>{formatValue(current[pollutant.key])}</strong>
            <small>{pollutant.unit}</small>
          </div>
        ))}
      </div>
      <div className="aqi-scale" aria-label={t('aqi.scaleLabel')}>
        <div className="aqi-scale-track">
          {AQI_CATEGORIES.map((item) => (
            <button
              aria-label={`${item.label}: ${item.min}–${Number.isFinite(item.max) ? item.max : '500+'}`}
              aria-pressed={selectedKey === item.key}
              className={selectedKey === item.key ? 'is-active' : ''}
              key={item.key}
              onClick={() => setSelectedKey(item.key)}
              style={{
                backgroundColor: item.color,
                color: item.key === 'unhealthy' ? '#000000' : item.textColor,
              }}
              title={item.label}
              type="button"
            >
              <span>{shortLabels[item.key]}</span>
              <small>{item.min}–{Number.isFinite(item.max) ? item.max : '500+'}</small>
            </button>
          ))}
        </div>
        {selectedCategory && (
          <div aria-live="polite" className="aqi-category-detail">
            <strong>{selectedCategory.label}</strong>
            <span>{selectedCategory.action}</span>
          </div>
        )}
      </div>
    </article>
  );
}
