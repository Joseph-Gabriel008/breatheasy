import { Icon } from './Icon.jsx';

/**
 * Accessible language selector.
 * @param {{language:string,languages:Array<object>,onChange:Function,t:Function}} props
 * @returns {JSX.Element}
 */
export function LanguageSwitcher({ language, languages, onChange, t }) {
  return (
    <label className="language-switcher">
      <Icon name="globe" size={17} />
      <span className="sr-only">{t('language.label')}</span>
      <select
        aria-label={t('language.label')}
        onChange={(event) => onChange(event.target.value)}
        value={language}
      >
        {languages.map((item) => (
          <option key={item.code} value={item.code}>
            {item.nativeLabel}
          </option>
        ))}
      </select>
    </label>
  );
}
