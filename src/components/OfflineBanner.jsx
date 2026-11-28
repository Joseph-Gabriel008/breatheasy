import { Icon } from './Icon.jsx';

/**
 * Announce offline or stale-data states.
 * @param {{online:boolean,stale:boolean,lastUpdated:string,t:Function}} props
 * @returns {JSX.Element|null}
 */
export function OfflineBanner({ online, stale, lastUpdated, t }) {
  if (online && !stale) return null;
  const time = lastUpdated
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
        new Date(lastUpdated),
      )
    : '';
  return (
    <div className="offline-banner" role="status">
      <Icon name="alert" size={18} />
      <span>
        {online ? t('offline.stale') : t('offline.banner')}{' '}
        {time && `${t('offline.lastUpdated')} ${time}`}
      </span>
    </div>
  );
}
