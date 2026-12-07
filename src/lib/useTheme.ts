import { useCallback, useEffect, useLayoutEffect, useState } from "react";

export type ThemePreference = "light" | "dark" | "system";

const STORAGE_KEY = "app-theme";

function isThemePreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

function getInitialPreference(): ThemePreference {
  const stored = localStorage.getItem(STORAGE_KEY);
  return isThemePreference(stored) ? stored : "system";
}

function resolveTheme(preference: ThemePreference): "light" | "dark" {
  if (preference !== "system") return preference;
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

export function useTheme() {
  const [preference, setPreferenceState] =
    useState<ThemePreference>(getInitialPreference);

  // Layout effect so the theme is applied before the first paint (no light flash in dark mode)
  useLayoutEffect(() => {
    const apply = () => {
      document.documentElement.setAttribute(
        "data-bs-theme",
        resolveTheme(preference),
      );
    };
    apply();
    localStorage.setItem(STORAGE_KEY, preference);

    if (preference === "system") {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      mq.addEventListener("change", apply);
      return () => mq.removeEventListener("change", apply);
    }
  }, [preference]);

  // A theme chosen on another of the extension's open pages (the popup, or a sidebar staying open
  // beside it), which share this storage
  useEffect(() => {
    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY && isThemePreference(event.newValue)) {
        setPreferenceState(event.newValue);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  const setTheme = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
  }, []);

  return { theme: preference, setTheme } as const;
}
