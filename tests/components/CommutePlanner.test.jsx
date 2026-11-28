import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CommutePlanner } from '../../src/components/CommutePlanner.jsx';

const actionLabels = {
  'commute.action': 'Action',
  'commute.choose': 'Choose commute',
  'commute.selected': 'Selected commute',
};
const t = (key) => actionLabels[key] || key;
const airQuality = { current: { usAqi: 120 }, forecast: [] };

function commuteRow(mode) {
  return screen
    .getByRole('rowheader', { name: new RegExp(`^commute\\.mode\\.${mode}(?:\\s|$)`) })
    .closest('tr');
}

function tableButton(mode) {
  return within(commuteRow(mode)).getByRole('button');
}

function quickButton(mode) {
  return within(screen.getByRole('group', { name: 'commute.tableCaption' })).getByRole('button', {
    name: new RegExp(`^commute.mode.${mode}:`),
  });
}

describe('CommutePlanner', () => {
  it('keeps the action column accessible and shares pressed state across both views', () => {
    const { rerender } = render(
      <CommutePlanner airQuality={airQuality} profile={{ commuteMode: 'car' }} t={t} />,
    );
    const table = screen.getByRole('table', { name: 'commute.tableCaption' });

    expect(within(table).getByRole('columnheader', { name: 'Action' })).toBeInTheDocument();
    expect(tableButton('car')).toHaveAttribute('aria-pressed', 'true');
    expect(tableButton('car')).toHaveTextContent('Selected commute');
    expect(tableButton('bike')).toHaveAttribute('aria-pressed', 'false');
    expect(tableButton('bike')).toHaveTextContent('Choose commute');
    expect(quickButton('car')).toHaveAttribute('aria-pressed', 'true');
    expect(quickButton('bike')).toHaveAttribute('aria-pressed', 'false');

    rerender(<CommutePlanner airQuality={airQuality} profile={{ commuteMode: 'bike' }} t={t} />);

    expect(tableButton('car')).toHaveAttribute('aria-pressed', 'false');
    expect(tableButton('bike')).toHaveAttribute('aria-pressed', 'true');
    expect(tableButton('bike')).toHaveTextContent('Selected commute');
    expect(quickButton('car')).toHaveAttribute('aria-pressed', 'false');
    expect(quickButton('bike')).toHaveAttribute('aria-pressed', 'true');
    expect(quickButton('bike')).toHaveTextContent('Selected commute');
  });

  it('reports table and quick selections before sending a success notification', () => {
    const onCommuteChange = vi.fn();
    const onNotify = vi.fn();
    render(
      <CommutePlanner
        airQuality={airQuality}
        onCommuteChange={onCommuteChange}
        onNotify={onNotify}
        profile={{ commuteMode: 'car' }}
        t={t}
      />,
    );

    fireEvent.click(tableButton('bike'));

    expect(onCommuteChange).toHaveBeenNthCalledWith(1, 'bike');
    expect(onNotify).toHaveBeenNthCalledWith(1, 'Selected commute: commute.mode.bike', 'success');
    expect(onCommuteChange.mock.invocationCallOrder[0]).toBeLessThan(
      onNotify.mock.invocationCallOrder[0],
    );

    fireEvent.click(quickButton('metro'));

    expect(onCommuteChange).toHaveBeenNthCalledWith(2, 'metro');
    expect(onNotify).toHaveBeenNthCalledWith(2, 'Selected commute: commute.mode.metro', 'success');
    expect(onCommuteChange.mock.invocationCallOrder[1]).toBeLessThan(
      onNotify.mock.invocationCallOrder[1],
    );
  });

  it('allows selection controls to render without optional callbacks', () => {
    render(<CommutePlanner airQuality={airQuality} profile={{ commuteMode: 'walk' }} t={t} />);

    expect(() => fireEvent.click(quickButton('bus'))).not.toThrow();
    expect(quickButton('bus')).toHaveAttribute('aria-pressed', 'false');
  });
});
