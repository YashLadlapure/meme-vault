import { useCallback, useEffect, useState } from 'react';

type Theme = 'light' | 'dark';

const read = (): Theme => (document.documentElement.dataset.theme as Theme) || 'light';

export function useTheme() {
  const [theme, setTheme] = useState<Theme>(read);

  // several components can toggle the theme, so follow the attribute itself
  useEffect(() => {
    const observer = new MutationObserver(() => setTheme(read()));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return () => observer.disconnect();
  }, []);

  const toggle = useCallback(() => {
    const next: Theme = read() === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('theme', next);
  }, []);

  return { theme, toggle };
}
