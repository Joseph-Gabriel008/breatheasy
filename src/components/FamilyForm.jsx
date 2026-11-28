import { useEffect, useState } from 'react';
import { normalizeFamilyProfile } from '../utils/validators.js';
import { MemberManager } from './MemberManager.jsx';
import { Icon } from './Icon.jsx';

const commuteModes = ['walk', 'bike', 'bus', 'metro', 'two-wheeler', 'car', 'carpool'];
const budgets = ['low', 'medium', 'high'];

/**
 * Edit the anonymous family profile.
 * @param {{profile:object,onSave:Function,t:Function}} props
 * @returns {JSX.Element}
 */
export function FamilyForm({ profile, onSave, t }) {
  const [draft, setDraft] = useState(profile);
  const [error, setError] = useState('');
  const [saved, setSaved] = useState(false);

  useEffect(() => setDraft(profile), [profile]);

  const update = (patch) => {
    setDraft((current) => ({ ...current, ...patch }));
    setSaved(false);
  };

  const submit = (event) => {
    event.preventDefault();
    if (!Number.isInteger(draft.memberCount) || draft.memberCount < 1 || draft.memberCount > 12) {
      setError(t('family.error'));
      return;
    }
    const normalized = normalizeFamilyProfile(draft);
    if (!normalized) {
      setError(t('family.error'));
      return;
    }
    setError('');
    onSave(normalized);
    setSaved(true);
  };

  return (
    <form className="family-form" noValidate onSubmit={submit}>
      <div className="form-grid">
        <label>
          <span>{t('family.memberCount')}</span>
          <input
            max="12"
            min="1"
            onChange={(event) => update({ memberCount: Number(event.target.value) })}
            type="number"
            value={draft.memberCount}
          />
        </label>
        <label>
          <span>{t('family.commute')}</span>
          <select
            onChange={(event) => update({ commuteMode: event.target.value })}
            value={draft.commuteMode}
          >
            {commuteModes.map((mode) => (
              <option key={mode} value={mode}>
                {t(`commute.mode.${mode}`)}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>{t('family.budget')}</span>
          <select onChange={(event) => update({ budget: event.target.value })} value={draft.budget}>
            {budgets.map((budget) => (
              <option key={budget} value={budget}>
                {t(`family.budget.${budget}`)}
              </option>
            ))}
          </select>
        </label>
      </div>

      <fieldset className="checkbox-grid">
        <legend>{t('family.who')}</legend>
        {[
          ['childrenUnder5', 'family.childrenUnder5'],
          ['schoolAge', 'family.schoolAge'],
          ['elderly', 'family.elderly'],
          ['pregnant', 'family.pregnant'],
          ['respiratorySensitive', 'family.respiratory'],
        ].map(([key, label]) => (
          <label className="check-label" key={key}>
            <input
              checked={draft[key]}
              onChange={(event) => update({ [key]: event.target.checked })}
              type="checkbox"
            />
            <span>{t(label)}</span>
          </label>
        ))}
      </fieldset>

      <fieldset className="checkbox-grid home-options">
        <legend>{t('family.home')}</legend>
        {[
          ['purifier', 'family.purifier'],
          ['sealedWindows', 'family.sealed'],
          ['exhaust', 'family.exhaust'],
        ].map(([key, label]) => (
          <label className="check-label" key={key}>
            <input
              checked={draft.home[key]}
              onChange={(event) => update({ home: { ...draft.home, [key]: event.target.checked } })}
              type="checkbox"
            />
            <span>{t(label)}</span>
          </label>
        ))}
      </fieldset>

      <MemberManager
        members={draft.namedMembers}
        onChange={(namedMembers) => update({ namedMembers })}
        t={t}
      />

      <div className="form-actions">
        <button className="button button-primary" type="submit">
          <Icon name="check" size={18} /> {t('family.save')}
        </button>
        <span className="form-status" aria-live="polite">
          {saved && t('family.saved')}
        </span>
      </div>
      <p className="field-message error-message" aria-live="polite">
        {error}
      </p>
    </form>
  );
}
