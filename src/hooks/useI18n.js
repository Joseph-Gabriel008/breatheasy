import { useCallback, useEffect } from 'react';
import { LANGUAGES, translate } from '../data/translations.js';
import { useLocalStorage } from './useLocalStorage.js';

/**
 * Provide lightweight multilingual UI state.
 * @returns {{language:string,setLanguage:Function,t:Function,languages:Array<object>}}
 */
export function useI18n() {
  const [language, setLanguage] = useLocalStorage('breatheeasy-language', 'en');

  useEffect(() => {
    const safeLanguage = LANGUAGES.some((item) => item.code === language) ? language : 'en';
    document.documentElement.lang = safeLanguage;
  }, [language]);

  const t = useCallback((key, variables = {}) => translate(language, key, variables), [language]);

  return { language, setLanguage, t, languages: LANGUAGES };
}
