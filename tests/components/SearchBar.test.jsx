import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SearchBar } from '../../src/components/SearchBar.jsx';
import { searchCities } from '../../src/services/airQualityService.js';

vi.mock('../../src/services/airQualityService.js', () => ({ searchCities: vi.fn() }));

const t = (key) => key;

describe('SearchBar', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    searchCities.mockResolvedValue([
      { id: '1', name: 'Delhi', admin1: 'Delhi', country: 'India', latitude: 28, longitude: 77 },
    ]);
  });

  afterEach(() => vi.useRealTimers());

  it('debounces city search by 400ms', async () => {
    render(<SearchBar locating={false} onLocate={vi.fn()} onSelect={vi.fn()} t={t} />);
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Del' } });
    expect(searchCities).not.toHaveBeenCalled();
    await act(async () => vi.advanceTimersByTimeAsync(399));
    expect(searchCities).not.toHaveBeenCalled();
    await act(async () => vi.advanceTimersByTimeAsync(1));
    expect(searchCities).toHaveBeenCalledWith('Del', expect.any(AbortSignal));
    expect(screen.getByRole('option')).toHaveTextContent('Delhi');
  });

  it('selects a city with the keyboard', async () => {
    const onSelect = vi.fn();
    render(<SearchBar locating={false} onLocate={vi.fn()} onSelect={onSelect} t={t} />);
    const input = screen.getByRole('combobox');
    fireEvent.change(input, { target: { value: 'Delhi' } });
    await act(async () => vi.advanceTimersByTimeAsync(400));
    fireEvent.keyDown(input, { key: 'ArrowDown' });
    fireEvent.keyDown(input, { key: 'Enter' });
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ name: 'Delhi' }));
  });

  it('offers popular cities and persists the selected city as recent', () => {
    vi.useRealTimers();
    localStorage.clear();
    const onSelect = vi.fn();
    render(<SearchBar locating={false} onLocate={vi.fn()} onSelect={onSelect} t={t} />);
    fireEvent.click(screen.getByRole('button', { name: 'New Delhi' }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ name: 'New Delhi' }));
    expect(JSON.parse(localStorage.getItem('breatheeasy-recent-cities'))[0].name).toBe('New Delhi');
  });

  it('announces no-results and API errors', async () => {
    searchCities.mockResolvedValueOnce([]).mockRejectedValueOnce(new Error('offline'));
    const { rerender } = render(
      <SearchBar locating={false} onLocate={vi.fn()} onSelect={vi.fn()} t={t} />,
    );
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Nowhere' } });
    await act(async () => vi.advanceTimersByTimeAsync(400));
    expect(screen.getByText('search.noResults')).toBeInTheDocument();
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'Failure' } });
    await act(async () => vi.advanceTimersByTimeAsync(400));
    expect(screen.getByText('search.error')).toBeInTheDocument();
    rerender(<SearchBar locating onLocate={vi.fn()} onSelect={vi.fn()} t={t} />);
  });
});
