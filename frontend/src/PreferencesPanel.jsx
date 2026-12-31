import { useState, useSyncExternalStore } from 'react';
import { preference, setPreference, resetPreferences } from './preferences';

const settings = [
  [
    'motion',
    'Motion',
    [
      ['auto', 'Use system preference'],
      ['reduce', 'Reduce motion'],
    ],
  ],
  [
    'workspaceText',
    'Text size',
    [
      ['auto', 'Browser default'],
      ['large', 'Large'],
      ['larger', 'Extra large'],
    ],
  ],
  [
    'workspaceContrast',
    'Contrast',
    [
      ['auto', 'Use system preference'],
      ['high', 'High contrast'],
    ],
  ],
];

function subscribe(update) {
  window.addEventListener('ops-preferences', update);
  return () => window.removeEventListener('ops-preferences', update);
}

function PreferenceField({ setting: [key, label, choices], setMessage }) {
  const value = useSyncExternalStore(subscribe, () => preference(key));
  return (
    <label>
      {label}
      <select
        value={value}
        onChange={(e) => {
          setPreference(key, e.target.value);
          setMessage(label + ' saved in this browser.');
        }}
      >
        {choices.map(([id, name]) => (
          <option key={id} value={id}>
            {name}
          </option>
        ))}
      </select>
    </label>
  );
}

export default function PreferencesPanel() {
  const [message, setMessage] = useState('');
  return (
    <section className="box preferences" aria-labelledby="preferenceTitle">
      <h2 id="preferenceTitle">Accessibility</h2>
      <p>
        Saved in this browser for all OpsMind workspaces. Motion also applies to
        the landing page. Your system settings stay unchanged.
      </p>
      <div className="preferenceFields">
        {settings.map((setting) => (
          <PreferenceField
            key={setting[0]}
            setting={setting}
            setMessage={setMessage}
          />
        ))}
      </div>
      <div className="actionsSmall">
        <button
          onClick={() => {
            resetPreferences();
            setMessage('Accessibility defaults restored.');
          }}
        >
          Reset accessibility preferences
        </button>
        <span role="status">{message}</span>
      </div>
    </section>
  );
}
