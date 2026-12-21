// Persistent user settings (localStorage, failure-tolerant).
const KEY = 'camnest.settings.v1';
const defaults = {
  lang: (typeof navigator !== 'undefined' && (navigator.language || '').startsWith('ar')) ? 'ar' : 'en',
  theme: 'auto',
  sim: false,
  grid: true,
  sound: true,
  mirror: true,
  quality: 'high',
  facing: 'environment',
  onboarded: false,
};
let saved = {};
try { saved = JSON.parse(localStorage.getItem(KEY) || '{}'); } catch { /* private mode */ }
export const settings = { ...defaults, ...saved };
export function save(patch) {
  Object.assign(settings, patch);
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch { /* ignore */ }
}
