import { Icon } from './Icon.jsx';

/**
 * Opt-in notification and AQI threshold settings.
 * @param {{notifications:object,threshold:number,onThreshold:Function,t:Function}} props
 * @returns {JSX.Element}
 */
export function AlertSettings({ notifications, threshold, onThreshold, t }) {
  const { supported, permission, enabled, enable, disable, sendBriefing, sendTest } = notifications;

  return (
    <div className="alert-settings">
      <div className="alert-intro">
        <span className="card-icon">
          <Icon name="bell" size={23} />
        </span>
        <div>
          <h3>{t('alerts.title')}</h3>
          <p>{t('alerts.description')}</p>
        </div>
      </div>
      <label className="threshold-control">
        <span>
          {t('alerts.threshold')} <strong>{threshold}</strong>
        </span>
        <input
          aria-valuetext={`AQI ${threshold}`}
          max="300"
          min="50"
          onChange={(event) => onThreshold(Number(event.target.value))}
          step="10"
          type="range"
          value={threshold}
        />
        <span className="range-labels">
          <small>50</small>
          <small>300</small>
        </span>
      </label>
      <div className="notification-actions">
        {!supported ? (
          <p className="inline-notice">{t('alerts.unsupported')}</p>
        ) : permission === 'denied' ? (
          <p className="inline-notice">{t('alerts.denied')}</p>
        ) : enabled ? (
          <>
            <span className="status-success">
              <Icon name="check" size={17} />
              {t('alerts.enabled')}
            </span>
            <button
              className="button button-secondary button-small"
              onClick={sendTest}
              type="button"
            >
              {t('alerts.test')}
            </button>
            <button
              className="button button-quiet button-small"
              onClick={sendBriefing}
              type="button"
            >
              {t('alerts.briefing')}
            </button>
            <button className="button button-quiet button-small" onClick={disable} type="button">
              {t('alerts.disable')}
            </button>
          </>
        ) : (
          <button className="button button-primary" onClick={enable} type="button">
            <Icon name="bell" size={18} />
            {t('alerts.enable')}
          </button>
        )}
      </div>
      <p className="privacy-note">{t('alerts.limitation')}</p>
    </div>
  );
}
