import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { FamilyForm } from '../../src/components/FamilyForm.jsx';
import { DEFAULT_PROFILE } from '../../src/data/defaultProfile.js';

const t = (key) => key;

describe('FamilyForm', () => {
  it('labels every primary input and saves a valid profile', () => {
    const onSave = vi.fn();
    render(<FamilyForm onSave={onSave} profile={DEFAULT_PROFILE} t={t} />);
    expect(screen.getByLabelText('family.memberCount')).toBeInTheDocument();
    expect(screen.getByLabelText('family.commute')).toBeInTheDocument();
    expect(screen.getByLabelText('family.budget')).toBeInTheDocument();
    expect(screen.getByLabelText('family.childrenUnder5')).toBeChecked();
    fireEvent.change(screen.getByLabelText('family.commute'), { target: { value: 'bus' } });
    fireEvent.click(screen.getByRole('button', { name: 'family.save' }));
    expect(onSave).toHaveBeenCalledWith(expect.objectContaining({ commuteMode: 'bus' }));
    expect(screen.getByText('family.saved')).toBeInTheDocument();
  });

  it('rejects an invalid member count accessibly', () => {
    render(<FamilyForm onSave={vi.fn()} profile={DEFAULT_PROFILE} t={t} />);
    fireEvent.change(screen.getByLabelText('family.memberCount'), { target: { value: '0' } });
    fireEvent.click(screen.getByRole('button', { name: 'family.save' }));
    expect(screen.getByText('family.error')).toBeInTheDocument();
  });

  it('renders named-member controls with labels', () => {
    render(<FamilyForm onSave={vi.fn()} profile={DEFAULT_PROFILE} t={t} />);
    expect(screen.getAllByLabelText('members.name')).toHaveLength(3);
    expect(screen.getAllByLabelText('members.role')).toHaveLength(3);
    expect(screen.getAllByLabelText('members.sensitive')).toHaveLength(3);
  });
});
