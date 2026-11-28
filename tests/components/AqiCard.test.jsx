import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AqiCard } from '../../src/components/AqiCard.jsx';

const t = (key) => key;

describe('AqiCard', () => {
  it('shows the AQI category as text, not color alone', () => {
    render(
      <AqiCard
        current={{ usAqi: 160, pm25: 58, pm10: 92, no2: 31, o3: 44, co: 700 }}
        fetchedAt="2026-11-27T08:00:00Z"
        t={t}
      />,
    );
    expect(screen.getByRole('heading', { name: 'Unhealthy' })).toBeInTheDocument();
    expect(screen.getByText('160')).toBeInTheDocument();
    expect(screen.getByText('PM2.5')).toBeInTheDocument();
  });

  it('lets users explore AQI categories with text and actions', () => {
    render(
      <AqiCard
        current={{ usAqi: 160, pm25: 58, pm10: 92, no2: 31, o3: 44, co: 700 }}
        fetchedAt="2026-11-27T08:00:00Z"
        t={t}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Good: 0–50' }));
    expect(screen.getByText(/Enjoy outdoor activities/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Good: 0–50' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('announces stale cached data', () => {
    render(
      <AqiCard
        current={{ usAqi: 45, pm25: 10, pm10: 20, no2: 5, o3: 30, co: 300 }}
        fetchedAt="2026-11-27T08:00:00Z"
        isStale
        t={t}
      />,
    );
    expect(screen.getByText('offline.cached')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Good' })).toBeInTheDocument();
  });
});
