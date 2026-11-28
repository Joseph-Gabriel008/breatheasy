import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { AqiCard } from './components/AqiCard.jsx';
import { Checklist } from './components/Checklist.jsx';
import { Disclaimer } from './components/Disclaimer.jsx';
import { FamilyForm } from './components/FamilyForm.jsx';
import { Icon } from './components/Icon.jsx';
import { LanguageSwitcher } from './components/LanguageSwitcher.jsx';
import { OfflineBanner } from './components/OfflineBanner.jsx';
import { PlanCards } from './components/PlanCards.jsx';
import { SearchBar } from './components/SearchBar.jsx';
import { ThemeSwitcher } from './components/ThemeSwitcher.jsx';
import { ToastProvider, useToast } from './components/ToastProvider.jsx';
import { DEFAULT_CHECKLIST, DEFAULT_LOCATION, DEFAULT_PROFILE } from './data/defaultProfile.js';
import { useActiveSection } from './hooks/useActiveSection.js';
import { useAdvice } from './hooks/useAdvice.js';
import { useAirQuality } from './hooks/useAirQuality.js';
import { useI18n } from './hooks/useI18n.js';
import { useLocalStorage } from './hooks/useLocalStorage.js';
import { useNotifications } from './hooks/useNotifications.js';
import { useOnlineStatus } from './hooks/useOnlineStatus.js';
import { useTheme } from './hooks/useTheme.js';
import { reverseGeocode } from './services/airQualityService.js';

const ForecastChart = lazy(() =>
  import('./components/ForecastChart.jsx').then((module) => ({ default: module.ForecastChart })),
);
const ChatPanel = lazy(() =>
  import('./components/ChatPanel.jsx').then((module) => ({ default: module.ChatPanel })),
);
const CommutePlanner = lazy(() =>
  import('./components/CommutePlanner.jsx').then((module) => ({ default: module.CommutePlanner })),
);
const HacksLibrary = lazy(() =>
  import('./components/HacksLibrary.jsx').then((module) => ({ default: module.HacksLibrary })),
);
const PurifierCalculator = lazy(() =>
  import('./components/PurifierCalculator.jsx').then((module) => ({
    default: module.PurifierCalculator,
  })),
);
const AlertSettings = lazy(() =>
  import('./components/AlertSettings.jsx').then((module) => ({ default: module.AlertSettings })),
);
const InsightsPanel = lazy(() =>
  import('./components/InsightsPanel.jsx').then((module) => ({ default: module.InsightsPanel })),
);

const navIcons = {
  dashboard: 'chart',
  plan: 'spark',
  commute: 'bus',
  hacks: 'home',
  tools: 'wind',
  insights: 'leaf',
};

const navItems = [
  ['dashboard', 'nav.dashboard'],
  ['plan', 'nav.plan'],
  ['commute', 'nav.commute'],
  ['hacks', 'nav.hacks'],
  ['tools', 'nav.tools'],
  ['insights', 'nav.insights'],
];

const sectionIds = navItems.map(([id]) => id);

function PanelLoader({ label = 'Loading' }) {
  return (
    <div aria-busy="true" className="panel panel-loader" role="status">
      <span className="skeleton skeleton-title" />
      <span className="skeleton skeleton-card" />
      <span className="sr-only">{label}</span>
    </div>
  );
}

function legacyCopy(text) {
  const field = document.createElement('textarea');
  field.value = text;
  field.setAttribute('readonly', '');
  field.style.position = 'fixed';
  field.style.opacity = '0';
  document.body.appendChild(field);
  field.select();
  const copied = document.execCommand('copy');
  field.remove();
  return copied;
}

function SmogIllustration({ t }) {
  return (
    <div aria-hidden="true" className="smog-illustration">
      <svg viewBox="0 0 520 360" role="presentation">
        <defs>
          <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#d9f3f1" />
            <stop offset="100%" stopColor="#f0fdfa" />
          </linearGradient>
          <linearGradient id="smog" x1="0" x2="1">
            <stop offset="0%" stopColor="#94a3b8" stopOpacity=".12" />
            <stop offset="50%" stopColor="#64748b" stopOpacity=".34" />
            <stop offset="100%" stopColor="#94a3b8" stopOpacity=".1" />
          </linearGradient>
        </defs>
        <rect x="18" y="18" width="484" height="324" rx="42" fill="url(#sky)" />
        <circle cx="384" cy="92" r="43" fill="#fbbf24" opacity=".72" />
        <path d="M60 282h400" stroke="#0f766e" strokeOpacity=".18" strokeWidth="3" />
        <g fill="#0f766e">
          <path
            d="M82 282V186h52v96M96 282v-57h24v57M151 282V148h67v134M167 282v-82h34v82M235 282V205h55v77M307 282V165h62v117M386 282V202h52v80"
            opacity=".82"
          />
        </g>
        <g fill="#ccfbf1">
          <path d="M94 201h12v14H94zM112 201h12v14h-12zM94 226h12v14H94zM112 226h12v14h-12zM164 166h13v17h-13zM185 166h13v17h-13zM164 196h13v17h-13zM185 196h13v17h-13zM248 222h12v14h-12zM269 222h12v14h-12zM320 184h12v16h-12zM341 184h12v16h-12zM398 220h12v14h-12zM418 220h12v14h-12z" />
        </g>
        <path
          d="M44 156c63-38 108 18 167-5s106-34 162-4 77 2 104-9v74c-62 30-111-12-168 5s-101 35-158 4-78-11-107 0Z"
          fill="url(#smog)"
        />
        <path
          d="M40 211c72-27 118 18 180-3s115-28 167-3 67 1 94-8"
          fill="none"
          stroke="#fff"
          strokeOpacity=".7"
          strokeWidth="13"
          strokeLinecap="round"
        />
        <path
          d="M73 247c54-18 91 12 143-2s96-18 143-2 73 4 94-3"
          fill="none"
          stroke="#fff"
          strokeOpacity=".46"
          strokeWidth="8"
          strokeLinecap="round"
        />
        <g transform="translate(236 264)">
          <path
            d="M0 31c-16 0-28-12-28-27v-18c0-9 7-16 16-16 7 0 13 4 15 10 3-6 8-10 15-10 9 0 16 7 16 16v18C34 19 18 31 0 31Z"
            fill="#fff"
          />
          <path
            d="M0-17v38M-10 2c-6-2-9-7-10-12M10 2c6-2 9-7 10-12"
            fill="none"
            stroke="#0f766e"
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      </svg>
      <div className="floating-note note-air">
        <Icon name="wind" size={17} />
        <span>{t('hero.liveData')}</span>
      </div>
      <div className="floating-note note-family">
        <Icon name="shield" size={17} />
        <span>{t('hero.familyFirst')}</span>
      </div>
    </div>
  );
}

/**
 * Main BreatheEasy application with localized feedback.
 * @returns {JSX.Element}
 */
export default function App() {
  const i18n = useI18n();
  return (
    <ToastProvider closeLabel={i18n.t('common.close')}>
      <BreatheEasyApp {...i18n} />
    </ToastProvider>
  );
}

function BreatheEasyApp({ language, setLanguage, t, languages }) {
  const { theme, setTheme } = useTheme();
  const { notify } = useToast();
  const activeSection = useActiveSection(sectionIds);
  const [profile, setProfile] = useLocalStorage('breatheeasy-profile-v1', DEFAULT_PROFILE);
  const [checklist, setChecklist] = useLocalStorage('breatheeasy-checklist-v1', DEFAULT_CHECKLIST);
  const [location, setLocation] = useState(DEFAULT_LOCATION);
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [chatOpen, setChatOpen] = useState(false);
  const [shareStatus, setShareStatus] = useState('');
  const [installPrompt, setInstallPrompt] = useState(null);
  const [adviceRevision, setAdviceRevision] = useState(0);
  const online = useOnlineStatus();
  const {
    data: airQuality,
    loading: airLoading,
    error: airError,
    refresh,
  } = useAirQuality(location);
  const advice = useAdvice(airQuality, profile, language);
  const notifications = useNotifications(airQuality, profile.alertThreshold, language);

  useEffect(() => {
    const today = new Date().toISOString().slice(0, 10);
    const lastChecklistDay = globalThis.localStorage.getItem('breatheeasy-checklist-day');
    if (lastChecklistDay !== today) {
      setChecklist((current) => current.map((item) => ({ ...item, completed: false })));
      globalThis.localStorage.setItem('breatheeasy-checklist-day', today);
    }
  }, [setChecklist]);

  useEffect(() => {
    if (!adviceRevision || !airQuality?.current) return undefined;
    const timer = globalThis.setTimeout(advice.generate, 450);
    return () => globalThis.clearTimeout(timer);
  }, [adviceRevision, airQuality, advice.generate]);

  useEffect(() => {
    const handleInstall = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    globalThis.addEventListener('beforeinstallprompt', handleInstall);
    return () => globalThis.removeEventListener('beforeinstallprompt', handleInstall);
  }, []);

  const handleLocate = () => {
    if (!navigator.geolocation) {
      setLocationError(t('search.geolocationUnsupported'));
      return;
    }
    setLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const coordinates = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
        };
        reverseGeocode(coordinates.latitude, coordinates.longitude)
          .then((place) => {
            setLocation({ ...place, accuracy: coordinates.accuracy });
            notify(t('search.locationFound', { name: place.name }), 'success');
          })
          .catch(() =>
            setLocation({
              id: 'current-location',
              name: t('search.currentLocation'),
              admin1: '',
              country: '',
              ...coordinates,
            }),
          )
          .finally(() => setLocating(false));
      },
      () => {
        setLocationError(t('search.geolocationDenied'));
        setLocating(false);
      },
      { enableHighAccuracy: false, timeout: 10000, maximumAge: 300000 },
    );
  };

  const handleProfileSave = useCallback(
    (nextProfile) => {
      setProfile(nextProfile);
      if (nextProfile.language !== language) setLanguage(nextProfile.language);
      setAdviceRevision((value) => value + 1);
      notify(t('family.saved'), 'success');
    },
    [language, notify, setLanguage, setProfile, t],
  );

  const changeLanguage = useCallback(
    (nextLanguage) => {
      if (nextLanguage === language) return;
      setLanguage(nextLanguage);
      setAdviceRevision((value) => value + 1);
    },
    [language, setLanguage],
  );

  const handleCommuteChange = useCallback(
    (mode) => {
      setProfile((current) => ({ ...current, commuteMode: mode }));
      setAdviceRevision((value) => value + 1);
      notify(t('commute.updated', { mode: t(`commute.mode.${mode}`) }), 'success');
    },
    [notify, setProfile, t],
  );

  const addChecklistItem = useCallback(
    (item) => {
      setChecklist((current) =>
        current.some((existing) => existing.id === item.id) ? current : [...current, item],
      );
      notify(t('checklist.added'), 'success');
    },
    [notify, setChecklist, t],
  );

  const handleChecklistChange = useCallback(
    (items) => {
      setChecklist(items);
      if (items.length && items.every((item) => item.completed)) {
        notify(t('checklist.allDone'), 'success');
      }
    },
    [notify, setChecklist, t],
  );

  const visibleChecklist = useMemo(
    () => checklist.map((item) => ({ ...item, label: item.label || t(item.labelKey) })),
    [checklist, t],
  );

  const planSummary = useMemo(() => {
    if (!airQuality?.current || !advice.plan) return '';
    return [
      'BreatheEasy family air plan',
      `${airQuality.location?.name || 'Current location'} · AQI ${airQuality.current.usAqi ?? '—'}`,
      `Risk: ${advice.plan.todayRisk?.level} — ${advice.plan.todayRisk?.reason}`,
      `Outdoor: ${advice.plan.outdoorWindows?.map((window) => `${window.start}–${window.end}`).join(', ') || 'Use cleaner forecast windows'}`,
      `School: ${advice.plan.schoolAdvice}`,
      `Commute: ${advice.plan.commuteAdvice}`,
      `Mask: ${advice.plan.maskGuidance}`,
      'This is general guidance, not medical advice.',
    ]
      .filter(Boolean)
      .join('\n');
  }, [advice.plan, airQuality]);

  const copySummary = async () => {
    if (!planSummary) return;
    try {
      await navigator.clipboard.writeText(planSummary);
      setShareStatus(t('share.copied'));
      notify(t('share.copied'), 'success');
    } catch {
      const copied = legacyCopy(planSummary);
      const message = t(copied ? 'share.copied' : 'share.copyFailed');
      setShareStatus(message);
      notify(message, copied ? 'success' : 'error');
    }
  };

  const sharePlan = async () => {
    if (!planSummary) return;
    if (navigator.share) {
      try {
        await navigator.share({ title: 'My BreatheEasy family plan', text: planSummary });
        setShareStatus(t('share.shared'));
        notify(t('share.shared'), 'success');
        return;
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
    }
    await copySummary();
  };

  const installApp = async () => {
    if (!installPrompt) return;
    await installPrompt.prompt();
    const choice = await installPrompt.userChoice;
    if (choice.outcome === 'accepted') {
      setInstallPrompt(null);
      notify(t('pwa.installed'), 'success');
    }
  };

  return (
    <>
      <a className="skip-link" href="#main-content">
        {t('common.skip')}
      </a>
      <OfflineBanner
        lastUpdated={airQuality?.fetchedAt}
        online={online}
        stale={airQuality?.isStale}
        t={t}
      />
      <header className="site-header">
        <div className="container header-inner">
          <a aria-label={t('brand.home')} className="brand" href="#top">
            <span className="brand-mark">
              <Icon name="wind" size={23} />
            </span>
            <span>
              Breathe<strong>Easy</strong>
            </span>
          </a>
          <nav aria-label={t('nav.label')} className="main-nav">
            {navItems.map(([id, key]) => (
              <a
                aria-current={activeSection === id ? 'location' : undefined}
                className={activeSection === id ? 'is-active' : ''}
                href={`#${id}`}
                key={id}
              >
                {t(key)}
              </a>
            ))}
          </nav>
          <div className="header-actions">
            <ThemeSwitcher onChange={setTheme} t={t} theme={theme} />
            <LanguageSwitcher
              language={language}
              languages={languages}
              onChange={changeLanguage}
              t={t}
            />
            {installPrompt && (
              <button
                className="button button-secondary button-small install-button"
                onClick={installApp}
                type="button"
              >
                <Icon name="download" size={16} />
                {t('pwa.install')}
              </button>
            )}
            <button
              className="button button-primary button-small chat-toggle"
              onClick={() => setChatOpen(true)}
              type="button"
            >
              <Icon name="chat" size={17} />
              {t('chat.open')}
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" tabIndex={-1}>
        <section className="hero" id="top">
          <div className="container hero-grid">
            <div className="hero-copy">
              <span className="hero-kicker">
                <Icon name="spark" size={16} />
                {t('hero.kicker')}
              </span>
              <h1>{t('hero.title')}</h1>
              <p className="hero-description">{t('hero.description')}</p>
              <SearchBar locating={locating} onLocate={handleLocate} onSelect={setLocation} t={t} />
              <p className="location-error" aria-live="polite">
                {locationError}
              </p>
              <div className="hero-trust">
                <span>
                  <Icon name="shield" size={16} />
                  {t('hero.noAccount')}
                </span>
                <span>
                  <Icon name="globe" size={16} />
                  {t('hero.liveData')}
                </span>
                <span>
                  <Icon name="leaf" size={16} />
                  {t('hero.familyFirst')}
                </span>
              </div>
            </div>
            <SmogIllustration t={t} />
          </div>
        </section>

        <div className="container content-stack">
          <section className="section" id="dashboard">
            <div className="section-heading">
              <div>
                <span className="eyebrow">{t('dashboard.eyebrow')}</span>
                <h2>
                  <Icon name="pin" size={23} />
                  {airQuality?.location?.name || location.name}
                </h2>
                <p>
                  {[location.admin1, location.country].filter(Boolean).join(', ')}
                  {location.accuracy
                    ? ` · ${t('location.accuracy', { accuracy: Math.round(location.accuracy) })}`
                    : ''}
                </p>
              </div>
              <button
                className="button button-secondary button-small"
                disabled={airLoading}
                onClick={refresh}
                type="button"
              >
                <Icon name="refresh" size={16} />
                {airLoading ? t('dashboard.refreshing') : t('dashboard.refresh')}
              </button>
            </div>
            {airError && (
              <p className="inline-notice" role="status">
                {airError}
              </p>
            )}
            {airLoading && !airQuality ? (
              <div aria-busy="true" className="dashboard-loading">
                <span className="skeleton skeleton-aqi" />
                <span className="skeleton skeleton-card" />
              </div>
            ) : airQuality ? (
              <div className="dashboard-grid">
                <AqiCard
                  current={airQuality.current}
                  fetchedAt={airQuality.fetchedAt}
                  isStale={airQuality.isStale}
                  t={t}
                />
                <Suspense fallback={<PanelLoader label={t('forecast.loading')} />}>
                  <ForecastChart forecast={airQuality.forecast} t={t} />
                </Suspense>
              </div>
            ) : (
              <div className="empty-state">
                <Icon name="wind" size={30} />
                <p>{t('dashboard.empty')}</p>
              </div>
            )}
            <div className="quick-actions" aria-label={t('quick.title')}>
              <a href="#plan">
                <span className="quick-action-icon"><Icon name="spark" size={20} /></span>
                <span><strong>{t('quick.plan')}</strong><small>{t('quick.planHelp')}</small></span>
                <Icon name="check" size={17} />
              </a>
              <a href="#commute">
                <span className="quick-action-icon"><Icon name="bus" size={20} /></span>
                <span><strong>{t('quick.commute')}</strong><small>{t('quick.commuteHelp')}</small></span>
                <Icon name="check" size={17} />
              </a>
              <a href="#hacks">
                <span className="quick-action-icon"><Icon name="home" size={20} /></span>
                <span><strong>{t('quick.hacks')}</strong><small>{t('quick.hacksHelp')}</small></span>
                <Icon name="check" size={17} />
              </a>
              <button onClick={() => setChatOpen(true)} type="button">
                <span className="quick-action-icon"><Icon name="chat" size={20} /></span>
                <span><strong>{t('quick.chat')}</strong><small>{t('quick.chatHelp')}</small></span>
                <Icon name="check" size={17} />
              </button>
            </div>
          </section>

          <section className="section" id="family">
            <div className="section-heading">
              <div>
                <span className="eyebrow">{t('family.eyebrow')}</span>
                <h2>{t('family.title')}</h2>
                <p>{t('family.subtitle')}</p>
              </div>
              <span className="soft-badge">
                <Icon name="shield" size={15} />
                {t('family.localOnly')}
              </span>
            </div>
            <div className="family-layout">
              <div className="panel">
                <FamilyForm onSave={handleProfileSave} profile={profile} t={t} />
              </div>
              <aside className="family-aside">
                <div className="family-aside-icon">
                  <Icon name="users" size={29} />
                </div>
                <h3>{t('family.whyTitle')}</h3>
                <p>{t('family.whyText')}</p>
                <ul className="text-list">
                  <li>
                    <Icon name="check" size={16} />
                    {t('family.benefit1')}
                  </li>
                  <li>
                    <Icon name="check" size={16} />
                    {t('family.benefit2')}
                  </li>
                  <li>
                    <Icon name="check" size={16} />
                    {t('family.benefit3')}
                  </li>
                </ul>
                <p className="privacy-note">{t('privacy.note')}</p>
              </aside>
            </div>
          </section>

          <section className="section" id="plan">
            <div className="section-heading">
              <div>
                <span className="eyebrow">{t('plan.eyebrow')}</span>
                <h2>{t('plan.title')}</h2>
                <p>{t('plan.subtitle')}</p>
              </div>
              <div className="plan-actions">
                <button
                  className="button button-secondary button-small"
                  disabled={!planSummary}
                  onClick={copySummary}
                  type="button"
                >
                  <Icon name="copy" size={16} />
                  {t('share.copy')}
                </button>
                <button
                  className="button button-secondary button-small"
                  disabled={!planSummary}
                  onClick={sharePlan}
                  type="button"
                >
                  <Icon name="share" size={16} />
                  {t('share.button')}
                </button>
                <button
                  className="button button-secondary button-small"
                  disabled={!advice.plan}
                  onClick={() => window.print()}
                  type="button"
                >
                  <Icon name="print" size={16} />
                  {t('share.pdf')}
                </button>
              </div>
            </div>
            <p aria-live="polite" className="sr-only">
              {shareStatus}
            </p>
            <div className="plan-layout">
              <PlanCards
                error={advice.error}
                loading={advice.loading}
                onRefresh={advice.generate}
                plan={advice.plan}
                source={advice.source}
                t={t}
              />
              <Checklist items={visibleChecklist} onChange={handleChecklistChange} t={t} />
            </div>
          </section>

          <section className="section" id="commute">
            <div className="section-heading">
              <div>
                <span className="eyebrow">{t('commute.eyebrow')}</span>
                <h2>{t('commute.title')}</h2>
                <p>{t('commute.subtitle')}</p>
              </div>
            </div>
            <div className="panel">
              <Suspense fallback={<PanelLoader label={t('common.loading')} />}>
                <CommutePlanner
                  airQuality={airQuality}
                  onCommuteChange={handleCommuteChange}
                  plan={advice.plan}
                  profile={profile}
                  t={t}
                />
              </Suspense>
            </div>
          </section>

          <section className="section" id="hacks">
            <div className="section-heading">
              <div>
                <span className="eyebrow">{t('hacks.eyebrow')}</span>
                <h2>{t('hacks.title')}</h2>
                <p>{t('hacks.subtitle')}</p>
              </div>
            </div>
            <Suspense fallback={<PanelLoader label={t('common.loading')} />}>
              <HacksLibrary onAdd={addChecklistItem} onNotify={notify} t={t} />
            </Suspense>
          </section>

          <section className="section" id="tools">
            <div className="section-heading">
              <div>
                <span className="eyebrow">{t('tools.eyebrow')}</span>
                <h2>{t('tools.title')}</h2>
                <p>{t('tools.subtitle')}</p>
              </div>
            </div>
            <div className="tools-grid">
              <div className="panel">
                <Suspense fallback={<PanelLoader label={t('common.loading')} />}>
                  <PurifierCalculator onNotify={notify} t={t} />
                </Suspense>
              </div>
              <div className="panel">
                <Suspense fallback={<PanelLoader label={t('common.loading')} />}>
                  <AlertSettings
                    notifications={notifications}
                    onThreshold={(alertThreshold) =>
                      setProfile((current) => ({ ...current, alertThreshold }))
                    }
                    threshold={profile.alertThreshold}
                    t={t}
                  />
                </Suspense>
              </div>
            </div>
          </section>

          <section className="section" id="insights">
            <div className="section-heading">
              <div>
                <span className="eyebrow">{t('insights.eyebrow')}</span>
                <h2>{t('insights.title')}</h2>
                <p>{t('insights.subtitle')}</p>
              </div>
            </div>
            <Suspense fallback={<PanelLoader label={t('common.loading')} />}>
              <InsightsPanel
                airQuality={airQuality}
                checklist={checklist}
                profile={profile}
                t={t}
              />
            </Suspense>
          </section>

          <Disclaimer t={t} />
        </div>
      </main>

      <footer className="site-footer">
        <div className="container footer-inner">
          <div>
            <a className="brand" href="#top">
              <span className="brand-mark">
                <Icon name="wind" size={21} />
              </span>
              <span>
                Breathe<strong>Easy</strong>
              </span>
            </a>
            <p>{t('footer.tagline')}</p>
          </div>
          <p>{t('privacy.note')}</p>
          <span>{t('footer.data')}</span>
        </div>
      </footer>

      <nav aria-label={t('nav.mobile')} className="mobile-bottom-nav">
        {navItems.slice(0, 5).map(([id, key]) => (
          <a
            aria-current={activeSection === id ? 'location' : undefined}
            className={activeSection === id ? 'is-active' : ''}
            href={`#${id}`}
            key={id}
          >
            <Icon name={navIcons[id]} size={20} />
            <span>{t(key)}</span>
          </a>
        ))}
        <button onClick={() => setChatOpen(true)} type="button">
          <Icon name="chat" size={20} />
          <span>{t('nav.chat')}</span>
        </button>
      </nav>

      {chatOpen && (
        <Suspense fallback={<PanelLoader label={t('chat.loading')} />}>
          <ChatPanel
            airQuality={airQuality}
            language={language}
            onClose={() => setChatOpen(false)}
            profile={profile}
            t={t}
          />
        </Suspense>
      )}
    </>
  );
}
