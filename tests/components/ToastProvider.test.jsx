import { StrictMode } from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider, useToast } from '../../src/components/ToastProvider.jsx';

function ToastTrigger({ message = 'Changes saved', tone = 'success', label = 'Notify' }) {
  const { notify } = useToast();

  return (
    <button type="button" onClick={() => notify(message, tone)}>
      {label}
    </button>
  );
}

describe('ToastProvider', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('announces tones with the appropriate roles, classes, and close labels', () => {
    render(
      <ToastProvider closeLabel="Dismiss notification">
        <ToastTrigger label="Show success" />
        <ToastTrigger label="Show error" tone="error" message="Something failed" />
        <ToastTrigger label="Show info" tone="info" message="Air quality updated" />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Show success' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show error' }));
    fireEvent.click(screen.getByRole('button', { name: 'Show info' }));

    const region = screen.getByText('Changes saved').closest('[aria-live="polite"]');
    expect(region).toHaveClass('toast-region');
    expect(screen.getAllByRole('status')).toHaveLength(2);
    expect(screen.getByRole('alert')).toHaveTextContent('Something failed');
    expect(screen.getByRole('alert')).toHaveClass('toast--error');
    expect(screen.getByText('Changes saved').closest('.toast')).toHaveClass('toast--success');
    expect(screen.getByText('Air quality updated').closest('.toast')).toHaveClass('toast--info');
    expect(screen.getAllByRole('button', { name: 'Dismiss notification' })).toHaveLength(3);
  });

  it('closes a toast manually and clears its timer', () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Notify' }));
    expect(vi.getTimerCount()).toBe(1);

    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    expect(screen.queryByText('Changes saved')).not.toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);

    act(() => vi.runAllTimers());
    expect(screen.queryByText('Changes saved')).not.toBeInTheDocument();
  });

  it('auto-dismisses a toast after exactly 4500ms', () => {
    render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Notify' }));
    act(() => vi.advanceTimersByTime(4499));
    expect(screen.getByRole('status')).toHaveTextContent('Changes saved');

    act(() => vi.advanceTimersByTime(1));
    expect(screen.queryByText('Changes saved')).not.toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps only the newest three toasts and cleans up evicted timers', () => {
    render(
      <ToastProvider>
        <ToastTrigger label="Toast 1" message="First" />
        <ToastTrigger label="Toast 2" message="Second" />
        <ToastTrigger label="Toast 3" message="Third" />
        <ToastTrigger label="Toast 4" message="Fourth" />
      </ToastProvider>,
    );

    ['Toast 1', 'Toast 2', 'Toast 3', 'Toast 4'].forEach((label) => {
      fireEvent.click(screen.getByRole('button', { name: label }));
    });

    expect(screen.queryByText('First')).not.toBeInTheDocument();
    expect(screen.getByText('Second')).toBeInTheDocument();
    expect(screen.getByText('Third')).toBeInTheDocument();
    expect(screen.getByText('Fourth')).toBeInTheDocument();
    expect(screen.getAllByRole('status')).toHaveLength(3);
    expect(vi.getTimerCount()).toBe(3);

    act(() => vi.advanceTimersByTime(4500));
    expect(screen.queryAllByRole('status')).toHaveLength(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('does not duplicate timers under StrictMode', () => {
    render(
      <StrictMode>
        <ToastProvider>
          <ToastTrigger />
        </ToastProvider>
      </StrictMode>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Notify' }));
    expect(screen.getAllByRole('status')).toHaveLength(1);
    expect(vi.getTimerCount()).toBe(1);

    act(() => vi.advanceTimersByTime(4500));
    expect(screen.queryByText('Changes saved')).not.toBeInTheDocument();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('clears pending timers when the provider unmounts', () => {
    const { unmount } = render(
      <ToastProvider>
        <ToastTrigger />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Notify' }));
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('renders messages as text rather than HTML', () => {
    const message = '<img src="x" onerror="alert(1)" />';
    const { container } = render(
      <ToastProvider>
        <ToastTrigger message={message} />
      </ToastProvider>,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Notify' }));
    expect(screen.getByText(message)).toBeInTheDocument();
    expect(container.querySelector('img')).not.toBeInTheDocument();
  });
});
