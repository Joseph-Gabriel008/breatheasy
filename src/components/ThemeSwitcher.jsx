import { Icon } from './Icon.jsx';

const THEME_OPTIONS = [
  { value: 'light', icon: 'sun', labelKey: 'theme.light' },
  { value: 'dark', icon: 'moon', labelKey: 'theme.dark' },
  { value: 'system', icon: 'monitor', labelKey: 'theme.system' },
];

/**
 * Accessible, keyboard-operable theme selector.
 * @param {{theme:'system'|'light'|'dark',onChange:Function,t:Function}} props
 * @returns {JSX.Element}
 */
export function ThemeSwitcher({ theme, onChange, t }) {
  return (
    <fieldset className="theme-switcher">
      <legend className="sr-only">{t('theme.label')}</legend>
      {THEME_OPTIONS.map((option) => (
        <button
          key={option.value}
          type="button"
          className="theme-option"
          aria-label={t(option.labelKey)}
          aria-pressed={theme === option.value}
          title={t(option.labelKey)}
          onClick={() => onChange(option.value)}
        >
          <Icon name={option.icon} size={18} />
          <span>{t(option.labelKey)}</span>
        </button>
      ))}
    </fieldset>
  );
}
