import { Icon } from './Icon.jsx';

/**
 * Display the non-diagnostic medical disclaimer.
 * @param {{t:Function,compact?:boolean}} props
 * @returns {JSX.Element}
 */
export function Disclaimer({ t, compact = false }) {
  return (
    <aside className={`disclaimer ${compact ? 'disclaimer-compact' : ''}`}>
      <Icon name="shield" size={20} />
      <p>{t('disclaimer.text')}</p>
    </aside>
  );
}
