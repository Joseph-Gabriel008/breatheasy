import { Icon } from './Icon.jsx';

const roles = ['infant', 'child', 'adult', 'elderly', 'pregnant'];

function createMember() {
  return {
    id: globalThis.crypto?.randomUUID?.() || `member-${Date.now()}`,
    name: '',
    age: '',
    role: 'adult',
    sensitive: false,
  };
}

/**
 * Add, edit, and remove named family members.
 * @param {{members:Array<object>,onChange:Function,t:Function}} props
 * @returns {JSX.Element}
 */
export function MemberManager({ members, onChange, t }) {
  const updateMember = (id, patch) => {
    onChange(members.map((member) => (member.id === id ? { ...member, ...patch } : member)));
  };

  return (
    <div className="member-manager">
      <div className="subsection-heading">
        <div>
          <h3>{t('members.title')}</h3>
          <p>{t('members.help')}</p>
        </div>
        <button
          className="button button-secondary button-small"
          disabled={members.length >= 12}
          onClick={() => onChange([...members, createMember()])}
          type="button"
        >
          <Icon name="plus" size={17} /> {t('members.add')}
        </button>
      </div>
      {members.length === 0 ? (
        <p className="empty-inline">{t('members.empty')}</p>
      ) : (
        <div className="member-list">
          {members.map((member, index) => (
            <fieldset className="member-row" key={member.id}>
              <legend className="sr-only">
                {t('members.member')} {index + 1}
              </legend>
              <label>
                <span>{t('members.name')}</span>
                <input
                  maxLength={30}
                  onChange={(event) => updateMember(member.id, { name: event.target.value })}
                  placeholder={t('members.namePlaceholder')}
                  type="text"
                  value={member.name}
                />
              </label>
              <label>
                <span>{t('members.age')}</span>
                <input
                  max="120"
                  min="0"
                  onChange={(event) => updateMember(member.id, { age: event.target.value })}
                  placeholder="4"
                  type="number"
                  value={member.age}
                />
              </label>
              <label>
                <span>{t('members.role')}</span>
                <select
                  onChange={(event) => updateMember(member.id, { role: event.target.value })}
                  value={member.role}
                >
                  {roles.map((role) => (
                    <option key={role} value={role}>
                      {t(`members.role.${role}`)}
                    </option>
                  ))}
                </select>
              </label>
              <label className="check-label member-sensitive">
                <input
                  checked={member.sensitive}
                  onChange={(event) => updateMember(member.id, { sensitive: event.target.checked })}
                  type="checkbox"
                />
                <span>{t('members.sensitive')}</span>
              </label>
              <button
                aria-label={`${t('members.remove')} ${member.name || index + 1}`}
                className="icon-button danger-button"
                onClick={() => onChange(members.filter((item) => item.id !== member.id))}
                type="button"
              >
                <Icon name="close" size={18} />
              </button>
            </fieldset>
          ))}
        </div>
      )}
    </div>
  );
}
