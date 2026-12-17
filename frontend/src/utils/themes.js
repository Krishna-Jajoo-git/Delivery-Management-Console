export const THEMES = [
  { id: 'emerald', name: 'Mint Fresh', swatch: '#059669' },
  { id: 'midnight', name: 'Midnight Dark', swatch: '#38bdf8' },
];

const STORAGE_KEY = 'dmc_theme';

export function getInitialTheme() {
  const saved = localStorage.getItem(STORAGE_KEY);
  return THEMES.some((t) => t.id === saved) ? saved : 'emerald';
}

export function applyTheme(themeId) {
  const valid = THEMES.some((t) => t.id === themeId) ? themeId : 'emerald';
  document.documentElement.setAttribute('data-theme', valid);
  localStorage.setItem(STORAGE_KEY, valid);
  return valid;
}
