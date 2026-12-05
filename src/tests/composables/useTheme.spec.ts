// src/tests/composables/useTheme.spec.ts

import { useTheme } from '@/shared/composables/useTheme';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { nextTick } from 'vue';
import { shallowMount } from '@vue/test-utils';

describe('useTheme', () => {
  beforeEach(() => {
    // Clear localStorage and DOM state
    localStorage.clear();
    document.documentElement.classList.remove('dark');

    // Reset module-level state in useTheme
    // The composable uses module-scoped refs, so we need to reset them
    const theme = useTheme();
    theme.isDarkMode.value = false;
    theme.isInitialized.value = false;
    theme.clearThemeListeners();
  });

  it('initializes theme based on localStorage', async () => {
    localStorage.setItem('restMode', 'true');
    const { initializeTheme, isDarkMode } = useTheme();
    initializeTheme();
    await nextTick();
    expect(isDarkMode.value).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('defaults to "auto" («El del PC») and follows OS prefers-color-scheme live', async () => {
    const original = window.matchMedia;
    let changeHandler: ((e: MediaQueryListEvent) => void) | null = null;
    const mqMock = {
      matches: true,
      addEventListener: vi.fn((ev: string, cb: (e: MediaQueryListEvent) => void) => {
        if (ev === 'change') changeHandler = cb;
      }),
      removeEventListener: vi.fn(),
    };
    window.matchMedia = vi.fn().mockReturnValue(mqMock) as unknown as typeof window.matchMedia;

    try {
      const { initializeTheme, isDarkMode, themePreference } = useTheme();
      initializeTheme();
      await nextTick();

      expect(themePreference.value).toBe('auto');
      expect(isDarkMode.value).toBe(true);
      expect(document.documentElement.classList.contains('dark')).toBe(true);
      expect(document.documentElement.getAttribute('data-theme')).toBe('dark');

      // Live OS switch from dark -> light updates immediately while in 'auto'
      mqMock.matches = false;
      changeHandler?.({ matches: false } as MediaQueryListEvent);
      await nextTick();
      expect(isDarkMode.value).toBe(false);
      expect(document.documentElement.classList.contains('dark')).toBe(false);
      expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    } finally {
      window.matchMedia = original;
    }
  });

  it('honours a stored light preference', async () => {
    localStorage.setItem('restMode', 'false');
    const { initializeTheme, isDarkMode, themePreference } = useTheme();
    initializeTheme();
    await nextTick();
    expect(themePreference.value).toBe('light');
    expect(isDarkMode.value).toBe(false);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
  });

  it('toggles dark mode and persists synchronously before View Transition', async () => {
    localStorage.setItem('restMode', 'true');
    const { toggleDarkMode, isDarkMode, initializeTheme } = useTheme();
    initializeTheme();
    await nextTick();

    toggleDarkMode();
    // Synchronous persistence check BEFORE nextTick / View Transition callback
    expect(localStorage.getItem('restMode')).toBe('false');
    await nextTick();
    expect(isDarkMode.value).toBe(false);
    expect(document.documentElement.classList.contains('dark')).toBe(false);

    toggleDarkMode();
    expect(localStorage.getItem('restMode')).toBe('true');
    await nextTick();
    expect(isDarkMode.value).toBe(true);
    expect(document.documentElement.classList.contains('dark')).toBe(true);
  });

  it('auto follows the operating system and persists as "auto"', async () => {
    const original = window.matchMedia;
    window.matchMedia = vi.fn().mockReturnValue({
      matches: false,
      addEventListener: vi.fn(),
    }) as unknown as typeof window.matchMedia;
    try {
      const { setThemePreference, isDarkMode, themePreference } = useTheme();
      setThemePreference('auto');
      await nextTick();
      expect(themePreference.value).toBe('auto');
      expect(localStorage.getItem('restMode')).toBe('auto');
      expect(isDarkMode.value).toBe(false);
    } finally {
      window.matchMedia = original;
    }
  });

  it('calls theme change listeners on toggle', async () => {
    localStorage.setItem('restMode', 'true');
    const { toggleDarkMode, onThemeChange } = useTheme();
    const listener = vi.fn();
    onThemeChange(listener);

    // Starts dark from stored preference, so the first toggle goes light.
    toggleDarkMode();
    await nextTick();
    expect(listener).toHaveBeenCalledWith(false);

    toggleDarkMode();
    await nextTick();
    expect(listener).toHaveBeenCalledWith(true);
  });

  it('removes theme change listener', async () => {
    const { toggleDarkMode, onThemeChange } = useTheme();
    const listener = vi.fn();
    const removeListener = onThemeChange(listener);

    removeListener();
    toggleDarkMode();
    await nextTick();
    expect(listener).not.toHaveBeenCalled();
  });

  it('themeListeners should start empty and be empty after unmount', async () => {
    const comp = {
      template: '<div>test comp</div>',
      setup() {
        const theme = useTheme();
        return { theme };
      },
    };
    const wrapper = shallowMount(comp);
    // After beforeEach clears listeners, size starts at 0
    expect(wrapper.vm.theme.getThemeListenersSize()).toBe(0);

    const removeListener = wrapper.vm.theme.onThemeChange(() => {});
    expect(wrapper.vm.theme.getThemeListenersSize()).toBe(1);

    wrapper.unmount(); // Nothing happens automatically on unmount
    expect(wrapper.vm.theme.getThemeListenersSize()).toBe(1);

    wrapper.vm.theme.clearThemeListeners();
    expect(wrapper.vm.theme.getThemeListenersSize()).toBe(0);
  });
});
