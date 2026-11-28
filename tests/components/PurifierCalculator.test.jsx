import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PurifierCalculator } from '../../src/components/PurifierCalculator.jsx';

const t = (key) => key;

describe('PurifierCalculator', () => {
  it('calculates room volume and recommended CADR', () => {
    render(<PurifierCalculator t={t} />);
    expect(screen.getByText('30.6 m³')).toBeInTheDocument();
    expect(screen.getByText('147')).toBeInTheDocument();
    expect(screen.getByText('calculator.addCadr')).toBeInTheDocument();
  });

  it('evaluates an existing purifier after the debounce', async () => {
    render(<PurifierCalculator t={t} />);
    fireEvent.change(screen.getByLabelText('calculator.cadr'), { target: { value: '200' } });
    await waitFor(() => expect(screen.getByText('6.5')).toBeInTheDocument(), { timeout: 1500 });
    expect(screen.getByText('calculator.adequate')).toBeInTheDocument();
  });

  it('selects a room preset and updates its pressed state', async () => {
    render(<PurifierCalculator t={t} />);
    const bedroom = screen.getByRole('button', { name: 'calculator.preset.bedroom' });
    const classroom = screen.getByRole('button', { name: 'calculator.preset.classroom' });
    expect(bedroom).toHaveAttribute('aria-pressed', 'true');

    fireEvent.click(classroom);
    expect(classroom).toHaveAttribute('aria-pressed', 'true');
    expect(bedroom).toHaveAttribute('aria-pressed', 'false');
    expect(screen.getByLabelText('calculator.length')).toHaveValue(20);
    expect(screen.getByLabelText('calculator.width')).toHaveValue(15);
    expect(screen.getByLabelText('calculator.height')).toHaveValue(9);
    expect(screen.getByLabelText('calculator.unit')).toHaveValue('ft');
    await waitFor(() => expect(screen.getByText('76.5 m³')).toBeInTheDocument(), {
      timeout: 1500,
    });
  });

  it('uses the rounded recommended CADR for the current room', async () => {
    const onNotify = vi.fn();
    render(<PurifierCalculator onNotify={onNotify} t={t} />);
    const useRecommended = screen.getByRole('button', { name: 'calculator.useRecommended' });
    const cadrInput = screen.getByLabelText('calculator.cadr');
    expect(useRecommended).toHaveClass('button', 'button-secondary', 'button-small');

    fireEvent.click(useRecommended);
    expect(cadrInput).toHaveValue(147);

    fireEvent.click(screen.getByRole('button', { name: 'calculator.preset.classroom' }));
    fireEvent.click(useRecommended);
    expect(cadrInput).toHaveValue(367);
    expect(onNotify).toHaveBeenLastCalledWith('calculator.useRecommended', 'success');
    await waitFor(() => expect(screen.getByText('calculator.adequate')).toBeInTheDocument(), {
      timeout: 1500,
    });
  });

  it('shows a validation message for impossible dimensions', async () => {
    render(<PurifierCalculator t={t} />);
    fireEvent.change(screen.getByLabelText('calculator.length'), { target: { value: '0' } });
    await waitFor(() => expect(screen.getByText('calculator.invalid')).toBeInTheDocument(), {
      timeout: 1500,
    });
  });
});
