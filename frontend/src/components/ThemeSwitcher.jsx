import { useState } from 'react';
import { THEMES, applyTheme, getInitialTheme } from '../utils/themes';

export function ThemeSwitcher() {
  const [themeId, setThemeId] = useState(() => getInitialTheme());
  const currentTheme = THEMES.find((t) => t.id === themeId) || THEMES[0];

  function handleCycleTheme() {
    const idx = THEMES.findIndex((t) => t.id === themeId);
    const next = THEMES[(idx + 1) % THEMES.length];
    setThemeId(applyTheme(next.id));
  }

  return (
    <button
      type="button"
      onClick={handleCycleTheme}
      title="Click to switch theme"
      className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-slate-50 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
    >
      <span
        className="inline-block h-2.5 w-2.5 rounded-full"
        style={{ backgroundColor: currentTheme.swatch }}
      />
      <span>Theme: {currentTheme.name}</span>
    </button>
  );
}
