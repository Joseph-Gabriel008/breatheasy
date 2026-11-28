import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ThemeSwitcher } from '../../src/components/ThemeSwitcher.jsx';
import { useTheme } from '../../src/hooks/useTheme.js';

const translations = {
  'theme.label': 'Color theme',
  'theme.light': 'Light',
  'theme.dark': 'Dark',
  'theme.system': 'System',
};
const t = (key) => translations[key] ?? key;
const originalMatchMedia = window.matchMedia;
let mediaQuery;

function createMediaQuery(initialMatches = false) {
  const listeners = new Set();

  return {
    matches: initialMatches,
    addEventListener: vi.fn((eventName, listener) => {
      if (eventName === 'change') listeners.add(listener);
    }),
    removeEventListener: vi.fn((eventName, listener) => {
      if (eventName === 'change') listeners.delete(listener);
    }),
    addListener: vi.fn((listener) => listeners.add(listener)),
    removeListener: vi.fn((listener) => listeners.delete(listener)),
    setMatches(matches) {
      this.matches = matches;
      listeners.forEach((listener) => listener({ matches }));
    },
  };
}

function Harness() {
  const { theme, setTheme } = useTheme();
  return <ThemeSwitcher theme={theme} onChange={setTheme} t={t} />;
}

describe('ThemeSwitcher and useTheme', () => {
  beforeEach(() => {
    localStorage.clear();
    delete document.documentElement.dataset.theme;
    mediaQuery = createMediaQuery();
    window.matchMedia = vi.fn(() => mediaQuery);
  });

  afterEach(() => {
    window.matchMedia = originalMatchMedia;
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('defaults to system, renders three accessible options, and applies the resolved theme', () => {
    render(<Harness />);

    expect(screen.getByRole('group', { name: 'Color theme' })).toBeInTheDocument();
    expect(screen.getAllByRole('button')).toHaveLength(3);
    screen.getAllByRole('button').forEach((button) => {
      expect(button).toHaveClass('theme-option');
      expect(button).toHaveAttribute('type', 'button');
      expect(button.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });

    expect(screen.getByRole('button', { name: 'Light' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByRole('button', { name: 'System' })).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('breatheeasy-theme')).toBe('system');
  });

  it('loads a persisted theme and persists keyboard changes', async () => {
    localStorage.setItem('breatheeasy-theme', 'dark');
    const user = userEvent.setup();
    render(<Harness />);

    expect(document.documentElement.dataset.theme).toBe('dark');
    expect(screen.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'true');

    await user.tab();
    expect(screen.getByRole('button', { name: 'Light' })).toHaveFocus();
    await user.keyboard('{Enter}');

    expect(screen.getByRole('button', { name: 'Light' })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'Dark' })).toHaveAttribute('aria-pressed', 'false');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('breatheeasy-theme')).toBe('light');
  });

  it('follows system changes only in system mode and resynchronizes when re-enabled', async () => {
    const user = userEvent.setup();
    render(<Harness />);

    expect(window.matchMedia).toHaveBeenCalledWith('(prefers-color-scheme: dark)');
    expect(mediaQuery.addEventListener).toHaveBeenCalledWith('change', expect.any(Function));

    act(() => mediaQuery.setMatches(true));
    expect(document.documentElement.dataset.theme).toBe('dark');

    await user.click(screen.getByRole('button', { name: 'Light' }));
    expect(mediaQuery.removeEventListener).toHaveBeenCalledWith('change', expect.any(Function));
    act(() => mediaQuery.setMatches(false));
    expect(document.documentElement.dataset.theme).toBe('light');

    await user.click(screen.getByRole('button', { name: 'System' }));
    expect(document.documentElement.dataset.theme).toBe('light');
    act(() => mediaQuery.setMatches(true));
    expect(document.documentElement.dataset.theme).toBe('dark');
  });

  it('ignores invalid stored values and unavailable matchMedia support', () => {
    localStorage.setItem('breatheeasy-theme', 'sepia');
    window.matchMedia = undefined;
    render(<Harness />);

    expect(screen.getByRole('button', { name: 'System' })).toHaveAttribute('aria-pressed', 'true');
    expect(document.documentElement.dataset.theme).toBe('light');
    expect(localStorage.getItem('breatheeasy-theme')).toBe('system');
  });
});
