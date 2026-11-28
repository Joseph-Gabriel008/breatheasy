import { Disclaimer } from './Disclaimer.jsx';
import { Icon } from './Icon.jsx';

function riskLabel(level, t) {
  const normalized = String(level || '')
    .toLowerCase()
    .replaceAll('_', '-');
  const key = `risk.${normalized}`;
  const translated = t(key);
  return translated === key ? level : translated;
}

function riskClass(level = '') {
  const value = level.toLowerCase();
  if (value.includes('hazard') || value.includes('severe')) return 'risk-critical';
  if (value.includes('very') || value.includes('high')) return 'risk-high';
  if (value.includes('unhealthy') || value.includes('moderate')) return 'risk-moderate';
  return 'risk-low';
}

function TextList({ items, icon = 'check' }) {
  if (!items?.length) return null;
  return (
    <ul className="text-list">
      {items.map((item, index) => (
        <li key={`${item}-${index}`}>
          <Icon name={icon} size={16} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Render validated AI or fallback plan data as text-only cards.
 * @param {{plan:object,loading:boolean,error:string,source:string,onRefresh:Function,t:Function}} props
 * @returns {JSX.Element}
 */
export function PlanCards({ plan, loading, error, source, onRefresh, t }) {
  if (loading && !plan) {
    return (
      <div aria-busy="true" className="plan-loading" role="status">
        <div className="skeleton skeleton-title" />
        <div className="skeleton skeleton-card" />
        <div className="skeleton skeleton-card" />
        <span className="sr-only">{t('plan.loading')}</span>
      </div>
    );
  }

  if (!plan) {
    return (
      <div className="empty-state">
        <Icon name="spark" size={28} />
        <p>{t('plan.empty')}</p>
      </div>
    );
  }

  const indoor = plan.indoorHacks || {};

  return (
    <div aria-busy={loading} className="plan-stack">
      <div className="plan-toolbar">
        <span className={`source-badge ${source === 'fallback' ? 'is-fallback' : ''}`}>
          <Icon name={source === 'fallback' ? 'shield' : 'spark'} size={15} />
          {source === 'fallback' ? t('plan.ruleBased') : t('plan.aiGenerated')}
        </span>
        <button
          className="button button-secondary button-small"
          disabled={loading}
          onClick={onRefresh}
          type="button"
        >
          <Icon name="refresh" size={16} /> {loading ? t('plan.refreshing') : t('plan.refresh')}
        </button>
      </div>
      {error && (
        <p className="inline-notice" role="status">
          {error}
        </p>
      )}

      <article className={`risk-hero ${riskClass(plan.todayRisk?.level)}`}>
        <div className="risk-icon">
          <Icon name="shield" size={28} />
        </div>
        <div>
          <span className="eyebrow">{t('plan.todayRisk')}</span>
          <h3>{riskLabel(plan.todayRisk?.level, t)}</h3>
          <p>{plan.todayRisk?.reason}</p>
        </div>
      </article>

      {plan.memberRisks?.length > 0 && (
        <div className="member-risk-grid" aria-label={t('plan.memberRisks')}>
          {plan.memberRisks.map((member, index) => (
            <article
              className={`member-risk ${riskClass(member.riskLevel)}`}
              key={`${member.name}-${index}`}
            >
              <div className="member-avatar" aria-hidden="true">
                {member.name?.slice(0, 1).toUpperCase() || '?'}
              </div>
              <div>
                <strong>{member.name}</strong>
                <span>{t(`members.role.${member.role}`)}</span>
              </div>
              <span className="risk-pill">{riskLabel(member.riskLevel, t)}</span>
              <p>{member.reason}</p>
            </article>
          ))}
        </div>
      )}

      <div className="plan-grid">
        <article className="plan-card">
          <div className="card-icon">
            <Icon name="clock" size={21} />
          </div>
          <h3>{t('plan.outdoor')}</h3>
          {plan.outdoorWindows?.length ? (
            <div className="window-list">
              {plan.outdoorWindows.map((window, index) => (
                <div key={`${window.start}-${index}`}>
                  <strong>
                    {window.start}–{window.end}
                  </strong>
                  <span>{window.label}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="empty-inline">{t('plan.noOutdoorWindow')}</p>
          )}
        </article>

        <article className="plan-card">
          <div className="card-icon">
            <Icon name="users" size={21} />
          </div>
          <h3>{t('plan.school')}</h3>
          <p>{plan.schoolAdvice}</p>
          <h4>{t('plan.commute')}</h4>
          <p>{plan.commuteAdvice}</p>
        </article>

        <article className="plan-card">
          <div className="card-icon">
            <Icon name="mask" size={21} />
          </div>
          <h3>{t('plan.mask')}</h3>
          <p>{plan.maskGuidance}</p>
          <h4>{t('plan.alternatives')}</h4>
          <TextList items={plan.lowEmissionAlternatives} icon="leaf" />
        </article>

        <article className="plan-card">
          <div className="card-icon">
            <Icon name="users" size={21} />
          </div>
          <h3>{t('plan.specialCare')}</h3>
          <TextList items={plan.kidsAndElderlyCare} />
        </article>
      </div>

      <article className="panel indoor-plan">
        <div className="panel-heading">
          <div>
            <span className="eyebrow">{t('plan.indoorEyebrow')}</span>
            <h3>{t('plan.indoor')}</h3>
          </div>
          <Icon name="home" size={24} />
        </div>
        <div className="indoor-grid">
          {Object.entries(indoor).map(([category, items]) => (
            <div key={category}>
              <h4>{t(`hacks.category.${category}`)}</h4>
              <TextList items={items} />
            </div>
          ))}
        </div>
      </article>

      <article className="emergency-card">
        <Icon name="alert" size={25} />
        <div>
          <h3>{t('plan.emergency')}</h3>
          <TextList items={plan.emergencyWarningSigns} icon="alert" />
        </div>
      </article>

      <article className="why-card">
        <Icon name="spark" size={22} />
        <div>
          <h3>{t('plan.whyThisAdvice')}</h3>
          <p>{plan.whyThisAdvice}</p>
          <p className="commute-tip">
            <strong>{t('plan.commuteTip')}:</strong> {plan.commuteTip}
          </p>
        </div>
      </article>
      <Disclaimer t={t} />
    </div>
  );
}
