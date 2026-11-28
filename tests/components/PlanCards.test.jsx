import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PlanCards } from '../../src/components/PlanCards.jsx';

const t = (key) => key;
const plan = {
  todayRisk: { level: 'High', reason: 'PM2.5 is elevated for sensitive family members.' },
  memberRisks: [
    { name: 'Aarav', role: 'child', riskLevel: 'High', reason: 'Young children are sensitive.' },
  ],
  outdoorWindows: [{ start: '11:00', end: '15:00', label: 'Lowest particles' }],
  schoolAdvice: 'Shorten outdoor breaks.',
  commuteAdvice: 'Use the metro and avoid peak traffic.',
  maskGuidance: 'Use a well-fitting N95 for adults.',
  lowEmissionAlternatives: ['Metro', 'Carpool'],
  indoorHacks: {
    ventilation: ['Ventilate during cleaner windows'],
    cleaning: ['Damp mop'],
    cooking: ['Use the exhaust'],
    filtration: ['Run the purifier'],
    plants: ['Minor aid only'],
    diy: ['Use a MERV-13 box fan safely'],
    purifier: ['Size by room volume'],
  },
  kidsAndElderlyCare: ['Keep inhalers accessible as prescribed'],
  emergencyWarningSigns: ['Severe breathing difficulty needs urgent care'],
  whyThisAdvice: 'Sensitive members need lower exposure.',
  commuteTip: 'Leave at noon.',
};

describe('PlanCards', () => {
  it('renders validated plan JSON as text in cards', () => {
    render(
      <PlanCards error="" loading={false} onRefresh={vi.fn()} plan={plan} source="gemini" t={t} />,
    );
    expect(screen.getByRole('heading', { name: 'High' })).toBeInTheDocument();
    expect(screen.getByText('Aarav')).toBeInTheDocument();
    expect(screen.getByText('11:00–15:00')).toBeInTheDocument();
    expect(screen.getByText('Use the metro and avoid peak traffic.')).toBeInTheDocument();
    expect(screen.getByText('Severe breathing difficulty needs urgent care')).toBeInTheDocument();
    expect(screen.getByText('Sensitive members need lower exposure.')).toBeInTheDocument();
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('shows a loading state and supports refresh', () => {
    const onRefresh = vi.fn();
    const { rerender } = render(
      <PlanCards error="" loading onRefresh={onRefresh} plan={null} source="fallback" t={t} />,
    );
    expect(screen.getByRole('status')).toHaveAttribute('aria-busy', 'true');
    rerender(
      <PlanCards
        error=""
        loading={false}
        onRefresh={onRefresh}
        plan={plan}
        source="fallback"
        t={t}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'plan.refresh' }));
    expect(onRefresh).toHaveBeenCalledOnce();
    expect(screen.getByText('plan.ruleBased')).toBeInTheDocument();
  });

  it('shows an empty state before a plan exists', () => {
    render(
      <PlanCards
        error=""
        loading={false}
        onRefresh={vi.fn()}
        plan={null}
        source="fallback"
        t={t}
      />,
    );
    expect(screen.getByText('plan.empty')).toBeInTheDocument();
  });
});
