import { useMemo, useState } from 'react';
import { useDebounce } from '../hooks/useDebounce.js';
import { calculateRoomAir } from '../utils/purifierCalc.js';
import { Icon } from './Icon.jsx';

const ROOM_PRESETS = [
  { id: 'bedroom', labelKey: 'calculator.preset.bedroom', length: '12', width: '10', height: '9' },
  {
    id: 'living-room',
    labelKey: 'calculator.preset.livingRoom',
    length: '15',
    width: '12',
    height: '9',
  },
  {
    id: 'classroom',
    labelKey: 'calculator.preset.classroom',
    length: '20',
    width: '15',
    height: '9',
  },
];
const DEFAULT_PRESET = ROOM_PRESETS[0];

/**
 * Debounced room volume and purifier adequacy calculator with room presets.
 * @param {{t:Function,onNotify?:Function}} props
 * @returns {JSX.Element}
 */
export function PurifierCalculator({ t, onNotify }) {
  const [length, setLength] = useState(DEFAULT_PRESET.length);
  const [width, setWidth] = useState(DEFAULT_PRESET.width);
  const [height, setHeight] = useState(DEFAULT_PRESET.height);
  const [unit, setUnit] = useState('ft');
  const [cadr, setCadr] = useState('');
  const debounced = useDebounce({ length, width, height, cadr }, 400);

  const currentResult = useMemo(
    () =>
      calculateRoomAir({
        length: Number(length),
        width: Number(width),
        ceilingHeight: Number(height),
        unit,
      }),
    [length, width, height, unit],
  );
  const recommendedCadr = Math.round(currentResult.recommendedCadr || 0);
  const canUseRecommended = Number.isFinite(currentResult.volumeM3) && currentResult.volumeM3 > 0;
  const previewLength = Math.max(Number(length) || 0, 0);
  const previewWidth = Math.max(Number(width) || 0, 0);
  const hasValidFootprint = previewLength > 0 && previewWidth > 0;

  const result = useMemo(
    () =>
      calculateRoomAir({
        length: Number(debounced.length),
        width: Number(debounced.width),
        ceilingHeight: Number(debounced.height),
        cadr: debounced.cadr === '' ? null : Number(debounced.cadr),
        unit,
      }),
    [debounced, unit],
  );

  const invalid = !result || !Number.isFinite(result.volumeM3) || result.volumeM3 <= 0;
  const isDebouncing =
    debounced.length !== length ||
    debounced.width !== width ||
    debounced.height !== height ||
    debounced.cadr !== cadr;

  const applyPreset = (preset) => {
    setLength(preset.length);
    setWidth(preset.width);
    setHeight(preset.height);
    setUnit('ft');
    onNotify?.(t(preset.labelKey), 'info');
  };

  const useRecommended = () => {
    if (!canUseRecommended) return;
    setCadr(String(recommendedCadr));
    onNotify?.(t('calculator.useRecommended'), 'success');
  };

  return (
    <div className="feature-stack">
      <div className="calculator-header">
        <h3>{t('calculator.title')}</h3>
        <p>{t('calculator.subtitle')}</p>
      </div>
      <div className="calculator-grid">
        <div className="calculator-inputs">
          <div aria-label={t('calculator.presets')} className="preset-chips" role="group">
            {ROOM_PRESETS.map((preset) => {
              const active =
                unit === 'ft' &&
                length === preset.length &&
                width === preset.width &&
                height === preset.height;
              return (
                <button
                  aria-pressed={active}
                  className="preset-chip"
                  key={preset.id}
                  onClick={() => applyPreset(preset)}
                  type="button"
                >
                  {t(preset.labelKey)}
                </button>
              );
            })}
          </div>
          <label>
            <span>{t('calculator.length')}</span>
            <input
              min="1"
              onChange={(event) => setLength(event.target.value)}
              step="0.1"
              type="number"
              value={length}
            />
          </label>
          <label>
            <span>{t('calculator.width')}</span>
            <input
              min="1"
              onChange={(event) => setWidth(event.target.value)}
              step="0.1"
              type="number"
              value={width}
            />
          </label>
          <label>
            <span>{t('calculator.height')}</span>
            <input
              min="1"
              onChange={(event) => setHeight(event.target.value)}
              step="0.1"
              type="number"
              value={height}
            />
          </label>
          <label>
            <span>{t('calculator.unit')}</span>
            <select onChange={(event) => setUnit(event.target.value)} value={unit}>
              <option value="ft">{t('calculator.feet')}</option>
              <option value="m">{t('calculator.metres')}</option>
            </select>
          </label>
          <label className="full-field">
            <span>{t('calculator.cadr')}</span>
            <input
              aria-label={t('calculator.cadr')}
              min="0"
              onChange={(event) => setCadr(event.target.value)}
              placeholder="200"
              step="1"
              type="number"
              value={cadr}
            />
            <small>m³/h · {t('calculator.optional')}</small>
          </label>
          <button
            className="button button-secondary button-small"
            disabled={!canUseRecommended}
            onClick={useRecommended}
            type="button"
          >
            {t('calculator.useRecommended')}
          </button>
        </div>
        <div aria-busy={isDebouncing} className="calculator-results" aria-live="polite">
          {invalid ? (
            <p className="error-message">{t('calculator.invalid')}</p>
          ) : (
            <>
              <div className="calculator-result-main">
                <span>{t('calculator.volume')}</span>
                <strong>{result.volumeM3.toFixed(1)} m³</strong>
              </div>
              <div className="calculator-metrics">
                <div>
                  <span>{t('calculator.recommended')}</span>
                  <strong>{Math.round(result.recommendedCadr || 0)}</strong>
                  <small>m³/h CADR</small>
                </div>
                <div>
                  <span>{t('calculator.ach')}</span>
                  <strong>{result.ach === null ? '—' : result.ach.toFixed(1)}</strong>
                  <small>{t('calculator.perHour')}</small>
                </div>
              </div>
              <div
                className={`adequacy ${cadr === '' ? 'is-neutral' : result.adequate ? 'is-good' : 'is-warning'}`}
              >
                <Icon
                  name={cadr === '' ? 'spark' : result.adequate ? 'check' : 'alert'}
                  size={21}
                />
                <div>
                  <strong>
                    {cadr === ''
                      ? t('calculator.addCadr')
                      : result.adequate
                        ? t('calculator.adequate')
                        : t('calculator.notAdequate')}
                  </strong>
                  <p>{result.explanation}</p>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
      <div
        aria-hidden="true"
        className="room-preview"
        style={{ '--room-length': previewLength, '--room-width': previewWidth }}
      >
        <span
          style={
            hasValidFootprint ? { aspectRatio: `${previewLength} / ${previewWidth}` } : undefined
          }
        />
      </div>
    </div>
  );
}
