import { Icon } from './Icon.jsx';

/**
 * Accessible daily checklist with persistent completion.
 * @param {{items:Array<object>,onChange:Function,t:Function}} props
 * @returns {JSX.Element}
 */
export function Checklist({ items, onChange, t }) {
  const completed = items.filter((item) => item.completed).length;
  const percent = items.length ? Math.round((completed / items.length) * 100) : 0;

  const toggle = (id) => {
    onChange(
      items.map((item) => (item.id === id ? { ...item, completed: !item.completed } : item)),
    );
  };

  return (
    <article className="panel checklist-panel">
      <div className="panel-heading">
        <div>
          <span className="eyebrow">{t('checklist.eyebrow')}</span>
          <h3>{t('checklist.title')}</h3>
        </div>
        <span className="soft-badge">
          {completed}/{items.length}
        </span>
      </div>
      <div
        aria-label={t('checklist.progress')}
        aria-valuemax={100}
        aria-valuemin={0}
        aria-valuenow={percent}
        className="progress-track"
        role="progressbar"
      >
        <span style={{ width: `${percent}%` }} />
      </div>
      <ul className="checklist">
        {items.map((item) => (
          <li key={item.id}>
            <label className={item.completed ? 'is-complete' : ''}>
              <input checked={item.completed} onChange={() => toggle(item.id)} type="checkbox" />
              <span className="custom-check">
                <Icon name="check" size={15} />
              </span>
              <span>{item.label}</span>
            </label>
          </li>
        ))}
      </ul>
      <p className="checklist-note">{t('checklist.note')}</p>
    </article>
  );
}
