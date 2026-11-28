import { lazy, Suspense, useEffect, useMemo } from 'react';
import { useLocalStorage } from '../hooks/useLocalStorage.js';
import { calculateCleanAirScore, calculateStreak } from '../utils/cleanAirScore.js';
import {
  CIGARETTE_EQUIVALENT_SOURCE,
  estimateCigaretteEquivalent,
} from '../utils/cigaretteEquivalent.js';
import { Icon } from './Icon.jsx';

const HistoryChart = lazy(() =>
  import('./HistoryChart.jsx').then((module) => ({ default: module.HistoryChart })),
);

/**
 * Family exposure estimates, clean-air score, streaks, and history.
 * @param {{airQuality:object,checklist:Array<object>,profile:object,t:Function}} props
 * @returns {JSX.Element}
 */
export function InsightsPanel({ airQuality, checklist, profile, t }) {
  const [activeDays, setActiveDays] = useLocalStorage('breatheeasy-active-days', []);
  const score = useMemo(
    () =>
      calculateCleanAirScore({
        checklist,
        commuteMode: profile.commuteMode,
        aqi: airQuality?.current,
      }),
    [airQuality, checklist, profile.commuteMode],
  );
  const streak = useMemo(() => calculateStreak(activeDays), [activeDays]);
  const cigarette = estimateCigaretteEquivalent(
    airQuality?.history?.at(-1)?.pm25 ?? airQuality?.current?.pm25 ?? 0,
  );

  useEffect(() => {
    if (!checklist.some((item) => item.completed)) return;
    const today = new Date().toISOString().slice(0, 10);
    if (!activeDays.includes(today)) setActiveDays([...activeDays, today].slice(-60));
  }, [activeDays, checklist, setActiveDays]);

  return (
    <div className="feature-stack">
      <div className="insight-grid">
        <article className="insight-card score-card">
          <span className="card-icon">
            <Icon name="leaf" size={22} />
          </span>
          <span className="eyebrow">{t('insights.score')}</span>
          <strong className="score-number">{score}</strong>
          <span className="score-total">/100</span>
          <div className="progress-track">
            <span style={{ width: `${score}%` }} />
          </div>
          <p>{t('insights.scoreHelp')}</p>
        </article>
        <article className="insight-card">
          <span className="card-icon">
            <Icon name="calendar" size={22} />
          </span>
          <span className="eyebrow">{t('insights.streak')}</span>
          <strong className="score-number">{streak.current}</strong>
          <span className="score-total">{t('insights.days')}</span>
          <p>{t('insights.bestStreak', { count: streak.best })}</p>
        </article>
        <article className="insight-card">
          <span className="card-icon">
            <Icon name="wind" size={22} />
          </span>
          <span className="eyebrow">{t('insights.exposure')}</span>
          <strong className="score-number">{cigarette.toFixed(1)}</strong>
          <span className="score-total">{t('insights.cigarettes')}</span>
          <p>{t('insights.exposureHelp')}</p>
        </article>
      </div>
      <p className="source-note">
        <Icon name="shield" size={15} />
        {CIGARETTE_EQUIVALENT_SOURCE}
      </p>
      <Suspense
        fallback={
          <div aria-busy="true" className="panel chart-skeleton">
            <span className="skeleton skeleton-title" />
            <span className="skeleton skeleton-card" />
          </div>
        }
      >
        <HistoryChart history={airQuality?.history || []} t={t} />
      </Suspense>
    </div>
  );
}
