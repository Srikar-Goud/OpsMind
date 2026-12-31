const options = {
  motion: ['auto', 'reduce'],
  workspaceText: ['auto', 'large', 'larger'],
  workspaceContrast: ['auto', 'high'],
};

export function preference(key) {
  const saved = localStorage.getItem(key);
  return options[key].includes(saved) ? saved : 'auto';
}

export function applyPreferences() {
  const root = globalThis.document.documentElement;
  const reduce = preference('motion') === 'reduce';
  const motionChanged = root.classList.contains('reduce') !== reduce;
  root.classList.toggle('reduce', reduce);
  root.dataset.workspaceText = preference('workspaceText');
  root.dataset.workspaceContrast = preference('workspaceContrast');
  if (motionChanged) globalThis.dispatchEvent(new Event('ops-motion'));
  globalThis.dispatchEvent(new Event('ops-preferences'));
}

export function setPreference(key, value) {
  if (value === 'auto') localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  applyPreferences();
}

export function resetPreferences() {
  for (const key of Object.keys(options)) localStorage.removeItem(key);
  applyPreferences();
}
