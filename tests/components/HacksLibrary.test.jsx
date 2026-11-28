import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HacksLibrary } from '../../src/components/HacksLibrary.jsx';
import hacks from '../../src/data/hacks.json';

const t = (key, variables = {}) => (variables.count ? `${key} ${variables.count}` : key);

describe('HacksLibrary', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => vi.useRealTimers());

  it('filters by category with keyboard-operable pressed chips', () => {
    render(<HacksLibrary onAdd={vi.fn()} t={t} />);
    const plants = hacks.find((hack) => hack.category === 'plants');
    const cooking = hacks.find((hack) => hack.category === 'cooking');
    const filter = screen.getByRole('button', { name: 'hacks.category.plants' });
    fireEvent.click(filter);
    expect(filter).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText(plants.title)).toBeInTheDocument();
    expect(screen.queryByText(cooking.title)).not.toBeInTheDocument();
  });

  it('debounces search and adds a result to the checklist without duplicates', async () => {
    vi.useFakeTimers();
    const onAdd = vi.fn();
    const onNotify = vi.fn();
    render(<HacksLibrary onAdd={onAdd} onNotify={onNotify} t={t} />);
    const target = hacks[0];
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: target.title } });
    await act(async () => vi.advanceTimersByTimeAsync(400));
    expect(screen.getByText(target.title)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'hacks.add' }));
    fireEvent.click(screen.getByRole('button', { name: 'hacks.added' }));
    expect(onAdd).toHaveBeenCalledTimes(1);
    expect(onAdd).toHaveBeenCalledWith(expect.objectContaining({ id: `hack-${target.id}` }));
    expect(onNotify).toHaveBeenCalledWith(target.title, 'success');
    expect(screen.getByRole('button', { name: 'hacks.added' })).toBeDisabled();
  });

  it('persists a bookmarked hack across remounts', () => {
    const target = hacks[0];
    const { unmount } = render(<HacksLibrary onAdd={vi.fn()} t={t} />);
    const card = screen.getByText(target.title).closest('article');
    fireEvent.click(within(card).getByRole('button', { name: 'hacks.save' }));

    expect(within(card).getByRole('button', { name: 'hacks.saved' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(JSON.parse(localStorage.getItem('breatheeasy-saved-hacks'))).toEqual([target.id]);

    unmount();
    render(<HacksLibrary onAdd={vi.fn()} t={t} />);
    const restoredCard = screen.getByText(target.title).closest('article');
    expect(within(restoredCard).getByRole('button', { name: 'hacks.saved' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('filters saved hacks, removes bookmarks, and shows the saved empty state', () => {
    const onNotify = vi.fn();
    render(<HacksLibrary onAdd={vi.fn()} onNotify={onNotify} t={t} />);
    const savedFilter = screen.getByRole('button', { name: 'hacks.saved' });
    fireEvent.click(savedFilter);
    expect(savedFilter).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByText('hacks.noSaved')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'hacks.all' }));
    const target = hacks[0];
    const other = hacks[1];
    const card = screen.getByText(target.title).closest('article');
    fireEvent.click(within(card).getByRole('button', { name: 'hacks.save' }));
    fireEvent.click(savedFilter);
    expect(screen.getByText(target.title)).toBeInTheDocument();
    expect(screen.queryByText(other.title)).not.toBeInTheDocument();

    fireEvent.click(within(card).getByRole('button', { name: 'hacks.saved' }));
    expect(screen.getByText('hacks.noSaved')).toBeInTheDocument();
    expect(JSON.parse(localStorage.getItem('breatheeasy-saved-hacks'))).toEqual([]);
    expect(onNotify).toHaveBeenNthCalledWith(1, target.title, 'success');
    expect(onNotify).toHaveBeenNthCalledWith(2, target.title, 'info');
  });

  it('shows myth-versus-fact and DIY safety content', () => {
    render(<HacksLibrary onAdd={vi.fn()} t={t} />);
    expect(screen.getByText('hacks.mythTitle')).toBeInTheDocument();
    expect(screen.getByText('hacks.diySafety')).toBeInTheDocument();
  });
});
