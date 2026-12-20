import type { Theme } from "er-chart-react";
import { useCallback, useLayoutEffect, useState } from "react";

import { loadString, saveString } from "@/features/storage/storage.js";
import { nextTheme, resolveTheme } from "@/utils/theme-choice.js";

import { applyTheme, prefersDark } from "./document.js";

/**
 * Light or dark, remembered under `storageKey` (the system's preference until someone chooses),
 * and the page put in it.
 */
export function useThemeChoice(storageKey: string): {
  readonly theme: Theme;
  readonly toggle: () => void;
} {
  const [theme, setTheme] = useState(() => resolveTheme(loadString(storageKey), prefersDark()));
  useLayoutEffect(() => {
    applyTheme(theme);
  }, [theme]);
  const toggle = useCallback(() => {
    setTheme((current) => {
      const next = nextTheme(current);
      saveString(storageKey, next);
      return next;
    });
  }, [storageKey]);
  return { theme, toggle };
}
