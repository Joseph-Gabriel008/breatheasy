import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import { LanguageSwitcher } from '../../src/components/LanguageSwitcher.jsx';
import { useI18n } from '../../src/hooks/useI18n.js';

function Harness() {
  const { language, languages, setLanguage, t } = useI18n();
  return (
    <LanguageSwitcher language={language} languages={languages} onChange={setLanguage} t={t} />
  );
}

describe('LanguageSwitcher', () => {
  beforeEach(() => localStorage.clear());

  it('changes the document language and persists the selection', () => {
    render(<Harness />);
    fireEvent.change(screen.getByLabelText('Select language'), { target: { value: 'ta' } });
    expect(document.documentElement.lang).toBe('ta');
    expect(JSON.parse(localStorage.getItem('breatheeasy-language'))).toBe('ta');
  });

  it('offers English, Tamil, and Hindi with native labels', () => {
    render(<Harness />);
    expect(screen.getByRole('option', { name: 'English' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'தமிழ்' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'हिन्दी' })).toBeInTheDocument();
  });
});
