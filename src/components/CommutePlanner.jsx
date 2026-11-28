import { useMemo } from 'react';
import { findBestDepartureWindows, scoreCommuteOptions } from '../utils/commuteScore.js';
import { formatWindowRange } from '../utils/timeFormat.js';
import { Icon } from './Icon.jsx';

const modeIcons = {
  walk: 'leaf',
  bike: 'leaf',
  bus: 'bus',
  metro: 'bus',
  'two-wheeler': 'wind',
  car: 'pin',
  carpool: 'users',
};

/**
 * Resolve action copy while allowing translation keys to be added separately.
 * @param {Function} t
 * @param {string} key
 * @param {string} fallback
 * @returns {string}
 */
function commuteActionText(t, key, fallback) {
  const label = t(key);
  return label === key ? fallback : label;
}

/**
 * Compare commute exposure, emissions, and cleaner departure windows.
 * @param {{airQuality:object,profile:object,plan?:object,t:Function,onCommuteChange?:Function,onNotify?:Function}} props
 * @returns {JSX.Element}
 */
export function CommutePlanner({ airQuality, profile, plan, t, onCommuteChange, onNotify }) {
  const options = useMemo(
    () =>
      scoreCommuteOptions({
        aqi: airQuality?.current || { usAqi: 0 },
        forecast: airQuality?.forecast || [],
        currentMode: profile.commuteMode,
      }),
    [airQuality, profile.commuteMode],
  );
  const windows = useMemo(
    () => findBestDepartureWindows(airQuality?.forecast || [], 3),
    [airQuality],
  );
  const best = options[0];
  const chooseLabel = commuteActionText(t, 'commute.choose', 'Choose');
  const selectedLabel = commuteActionText(t, 'commute.selected', 'Selected');
  const actionLabel = commuteActionText(t, 'commute.action', 'Action');

  const selectCommute = (mode) => {
    onCommuteChange?.(mode);
    onNotify?.(`${selectedLabel}: ${t(`commute.mode.${mode}`)}`, 'success');
  };

  return (
    <div className="feature-stack">
      <div className="departure-card">
        <div className="card-icon">
          <Icon name="clock" size={22} />
        </div>
        <div>
          <span className="eyebrow">{t('commute.windowsEyebrow')}</span>
          <h3>
            {windows[0]
              ? `${formatWindowRange(windows[0])} · ${windows[0].label}`
              : t('commute.noForecast')}
          </h3>
          <p>{t('commute.windowsHelp')}</p>
        </div>
      </div>

      {best && (
        <div className="best-commute">
          <div>
            <span className="eyebrow">{t('commute.best')}</span>
            <h3>
              <Icon name={modeIcons[best.mode]} size={23} /> {t(`commute.mode.${best.mode}`)}
            </h3>
            <p>{best.reason}</p>
          </div>
          <div className="co2-saving">
            <strong>{best.estimatedCO2SavedKg.toFixed(2)}</strong>
            <span>kg CO₂ {t('commute.saved')}</span>
            <small>{t('commute.estimateNote')}</small>
          </div>
        </div>
      )}

      <div aria-label={t('commute.tableCaption')} className="commute-quick-options" role="group">
        {options.map((option) => {
          const isCurrent = option.mode === profile.commuteMode;
          const modeLabel = t(`commute.mode.${option.mode}`);
          const choiceLabel = isCurrent ? selectedLabel : chooseLabel;
          return (
            <button
              aria-label={`${modeLabel}: ${choiceLabel}`}
              aria-pressed={isCurrent}
              className={`commute-quick-option${isCurrent ? ' is-current' : ''}`}
              key={option.mode}
              onClick={() => selectCommute(option.mode)}
              type="button"
            >
              <Icon name={modeIcons[option.mode]} size={17} />
              <span>{modeLabel}</span>
              <small>{choiceLabel}</small>
            </button>
          );
        })}
      </div>

      <div className="commute-table table-scroll">
        <table>
          <caption className="sr-only">{t('commute.tableCaption')}</caption>
          <thead>
            <tr>
              <th scope="col">{t('commute.option')}</th>
              <th scope="col">{t('commute.exposure')}</th>
              <th scope="col">{t('commute.emissions')}</th>
              <th scope="col">{t('commute.suitability')}</th>
              <th scope="col">
                <span className="sr-only">{actionLabel}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {options.map((option) => {
              const isCurrent = option.mode === profile.commuteMode;
              const modeLabel = t(`commute.mode.${option.mode}`);
              const choiceLabel = isCurrent ? selectedLabel : chooseLabel;
              return (
                <tr className={isCurrent ? 'is-current' : ''} key={option.mode}>
                  <th scope="row">
                    <Icon name={modeIcons[option.mode]} size={17} />
                    {modeLabel}
                    {isCurrent && <span className="current-pill">{t('commute.current')}</span>}
                  </th>
                  <td>
                    <ScoreBar label={t('commute.exposure')} value={option.exposureScore} />
                  </td>
                  <td>
                    <ScoreBar label={t('commute.emissions')} value={option.emissionsScore} />
                  </td>
                  <td>
                    <strong>{option.suitabilityScore}</strong>/100
                  </td>
                  <td>
                    <button
                      aria-label={`${modeLabel}: ${choiceLabel}`}
                      aria-pressed={isCurrent}
                      className="commute-select"
                      onClick={() => selectCommute(option.mode)}
                      type="button"
                    >
                      {choiceLabel}
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {plan?.commuteTip && (
        <div className="ai-tip">
          <Icon name="spark" size={21} />
          <div>
            <strong>{t('plan.commuteTip')}</strong>
            <p>{plan.commuteTip}</p>
          </div>
        </div>
      )}
      <p className="estimate-note">{t('commute.method')}</p>
    </div>
  );
}

function ScoreBar({ label, value }) {
  return (
    <span aria-label={`${label}: ${value} out of 100`} className="score-bar">
      <span style={{ width: `${value}%` }} />
      <span className="sr-only">{value}</span>
    </span>
  );
}
