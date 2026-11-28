import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemberManager } from '../../src/components/MemberManager.jsx';

const t = (key) => key;
const initial = [{ id: '1', name: 'Aarav', age: 4, role: 'child', sensitive: true }];

describe('MemberManager', () => {
  it('adds a named member with accessible fields', () => {
    const onChange = vi.fn();
    render(<MemberManager members={initial} onChange={onChange} t={t} />);
    fireEvent.click(screen.getByRole('button', { name: 'members.add' }));
    const next = onChange.mock.calls[0][0];
    expect(next).toHaveLength(2);
    expect(next[1]).toEqual(expect.objectContaining({ role: 'adult', sensitive: false }));
  });

  it('removes a member without requiring free-text medical data', () => {
    const onChange = vi.fn();
    render(<MemberManager members={initial} onChange={onChange} t={t} />);
    fireEvent.click(screen.getByRole('button', { name: 'members.remove Aarav' }));
    expect(onChange).toHaveBeenCalledWith([]);
    expect(screen.queryByLabelText(/medical/i)).not.toBeInTheDocument();
  });
});
