// src/shared/composables/useTheme.ts

import { liquidSwitch, type ThemeOrigin } from '@/shared/utils/themeTransition';
import { ref, watch } from 'vue';

/**
 * Theme preference (Dashboard v14 + GoDatalize):
 *  - 'auto'  — follow the operating system's prefers-color-scheme live ("El del PC", default)
 *  - 'light' — always light
 *  - 'dark'  — always dark
 *
 * Persisted in localStorage under 'restMode' as 'auto' | 'false' (light) | 'true' (dark),
 * matching the synchronous pre-paint script in `/dist/theme-init.js`.
 */
export type ThemePreference = 'dark' | 'light' | 'auto';

const STORAGE_KEY = 'restMode';

const isDarkMode = ref(false);
const themePreference = ref<ThemePreference>('auto');
const themeListeners = new Set<(isDark: boolean) => void>();
const isInitialized = ref(false);

let systemQuery: MediaQueryList | null = null;

function readStoredPreference(): ThemePreference {
  try {
    const stored = typeof localStorage !== 'undefined' ? localStorage.getItem(STORAGE_KEY) : null;
    if (stored === 'true' || stored === 'dark') return 'dark';
    if (stored === 'false' || stored === 'light') return 'light';
    return 'auto';
  } catch {
    return 'auto';
  }
}

function storePreference(preference: ThemePreference): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const value = preference === 'auto' ? 'auto' : String(preference === 'dark');
    localStorage.setItem(STORAGE_KEY, value);
  } catch {
    /* ignore storage quota / private mode errors */
  }
}

function systemPrefersDark(): boolean {
  return (
    typeof window !== 'undefined' &&
    'matchMedia' in window &&
    !!window.matchMedia('(prefers-color-scheme: dark)')?.matches
  );
}

function resolveIsDark(preference: ThemePreference): boolean {
  if (preference === 'auto') return systemPrefersDark();
  return preference === 'dark';
}

export function useTheme() {
  const notify = () => themeListeners.forEach((listener) => listener(isDarkMode.value));

  const updateDarkMode = () => {
    if (typeof document === 'undefined') return;
    const dark = isDarkMode.value;
    const root = document.documentElement;
    root.classList.toggle('dark', dark);
    root.classList.toggle('light', !dark);
    root.setAttribute('data-theme', dark ? 'dark' : 'light');
    root.setAttribute('data-theme-pref', themePreference.value);
    root.style.setProperty('--bg-color', dark ? '#0a0e14' : '#f5f7fa');
    root.style.setProperty('--text-color', dark ? '#e8edf4' : '#0a0e14');
  };

  const attachSystemListener = () => {
    if (typeof window === 'undefined' || !('matchMedia' in window)) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    if (mq && systemQuery !== mq) {
      systemQuery?.removeEventListener?.('change', onSystemChange);
      systemQuery = mq;
      systemQuery?.addEventListener?.('change', onSystemChange);
    }
  };

  const onSystemChange = (event?: MediaQueryListEvent) => {
    if (themePreference.value !== 'auto') return;
    const nextDark = typeof event?.matches === 'boolean' ? event.matches : systemPrefersDark();
    isDarkMode.value = nextDark;
    updateDarkMode();
    notify();
  };

  const initializeTheme = () => {
    attachSystemListener();
    if (isInitialized.value) return;
    themePreference.value = readStoredPreference();
    isDarkMode.value = resolveIsDark(themePreference.value);
    updateDarkMode();
    isInitialized.value = true;
  };

  const onThemeChange = (callback: (isDark: boolean) => void) => {
    themeListeners.add(callback);
    return () => themeListeners.delete(callback);
  };

  /**
   * Set an explicit preference ('dark' | 'light' | 'auto'), persist immediately
   * BEFORE any View Transition, and animate with the liquid blob if an origin is given.
   */
  const setThemePreference = (preference: ThemePreference, origin?: ThemeOrigin) => {
    if (!isInitialized.value) initializeTheme();
    const prevDark = isDarkMode.value;
    const nextDark = resolveIsDark(preference);

    // Always persist synchronously on the click itself before starting View Transition!
    themePreference.value = preference;
    storePreference(preference);

    if (prevDark === nextDark) {
      updateDarkMode();
      return;
    }

    liquidSwitch(origin, () => {
      isDarkMode.value = nextDark;
      updateDarkMode();
      notify();
    });
  };

  /** Flip between explicit dark and light (leaves 'auto'). */
  const toggleDarkMode = (origin?: ThemeOrigin) => {
    if (!isInitialized.value) initializeTheme();
    setThemePreference(isDarkMode.value ? 'light' : 'dark', origin);
  };

  const setTheme = (themeName: string, origin?: ThemeOrigin) => {
    const preferences: ThemePreference[] = ['dark', 'light', 'auto'];
    const preference = preferences.find((p) => p === themeName) ?? 'auto';
    setThemePreference(preference, origin);
  };

  function getThemeListenersSize() {
    return themeListeners.size;
  }

  watch(isDarkMode, updateDarkMode);

  return {
    isDarkMode,
    themePreference,
    toggleDarkMode,
    setThemePreference,
    initializeTheme,
    onThemeChange,
    setTheme,
    isInitialized,
    getThemeListenersSize,
    clearThemeListeners: () => themeListeners.clear(),
  };
}
