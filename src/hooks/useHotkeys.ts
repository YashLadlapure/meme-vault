import { useEffect, useRef } from 'react';

interface Hotkey {
  key: string;
  mod?: boolean;
  run: () => void;
}

const isTyping = (el: EventTarget | null) => {
  if (!(el instanceof HTMLElement)) return false;
  return el.isContentEditable || ['INPUT', 'TEXTAREA', 'SELECT'].includes(el.tagName);
};

// Bare keys are ignored while typing; mod+key works everywhere.
export function useHotkeys(keys: Hotkey[], enabled = true) {
  const ref = useRef(keys);
  ref.current = keys;

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      const hasMod = e.metaKey || e.ctrlKey;
      for (const hk of ref.current) {
        if (e.key.toLowerCase() !== hk.key) continue;
        if (hk.mod) {
          if (!hasMod) continue;
        } else if (hasMod || e.altKey || isTyping(e.target) || document.querySelector('[role="dialog"]')) {
          continue;
        }
        e.preventDefault();
        hk.run();
        return;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [enabled]);
}
