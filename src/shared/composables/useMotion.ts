// src/shared/composables/useMotion.ts
//
// Motion preferences and entrance choreography (Dashboard v14):
// - Intro plays once per browser session (sessionStorage 'godatalize-intro-played')
// - "Replay intro animation" replays it on demand
// - "Reduce motion" persists in localStorage ('godatalize-motion') and syncs
//   data-motion="reduced|full" on <html>; OS prefers-reduced-motion is also respected.
// - Safe text-node countUp helper that preserves sibling/child spans and locale format.

import { computed, ref } from 'vue';

const MOTION_STORAGE_KEY = 'godatalize-motion';
const INTRO_SESSION_KEY = 'godatalize-intro-played';

function readStoredReduceMotion(): boolean {
  try {
    return typeof localStorage !== 'undefined' && localStorage.getItem(MOTION_STORAGE_KEY) === 'reduced';
  } catch {
    return false;
  }
}

function checkSessionIntroNeeded(): boolean {
  try {
    if (typeof sessionStorage === 'undefined') return false;
    if (sessionStorage.getItem(INTRO_SESSION_KEY) === '1') return false;
    sessionStorage.setItem(INTRO_SESSION_KEY, '1');
    return true;
  } catch {
    return false;
  }
}

const reduceMotion = ref<boolean>(readStoredReduceMotion());
const introKey = ref<number>(0);
const booting = ref<boolean>(false);
const initialized = ref<boolean>(false);
let bootTimer: ReturnType<typeof setTimeout> | null = null;

function syncMotionDom(reduced: boolean): void {
  if (typeof document === 'undefined') return;
  document.documentElement.setAttribute('data-motion', reduced ? 'reduced' : 'full');
}

function triggerBootWindow(): void {
  if (bootTimer) clearTimeout(bootTimer);
  booting.value = true;
  bootTimer = setTimeout(() => {
    booting.value = false;
  }, 2800);
}

export function useMotion() {
  const initializeMotion = () => {
    if (initialized.value) return;
    reduceMotion.value = readStoredReduceMotion();
    syncMotionDom(reduceMotion.value);
    if (!reduceMotion.value && checkSessionIntroNeeded()) {
      triggerBootWindow();
    }
    initialized.value = true;
  };

  const setReduceMotion = (next: boolean) => {
    reduceMotion.value = next;
    try {
      if (typeof localStorage !== 'undefined') {
        localStorage.setItem(MOTION_STORAGE_KEY, next ? 'reduced' : 'full');
      }
    } catch {
      /* ignore private mode */
    }
    syncMotionDom(next);
    if (next && booting.value) {
      booting.value = false;
    }
  };

  const toggleReduceMotion = () => {
    setReduceMotion(!reduceMotion.value);
  };

  const replayIntro = () => {
    if (reduceMotion.value) {
      setReduceMotion(false);
    }
    try {
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.setItem(INTRO_SESSION_KEY, '1');
      }
    } catch {
      /* ignore */
    }
    introKey.value += 1;
    triggerBootWindow();
    if (typeof window !== 'undefined' && typeof window.scrollTo === 'function') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const osPrefersReduced = computed(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return false;
    return !!window.matchMedia('(prefers-reduced-motion: reduce)')?.matches;
  });

  const isMotionReduced = computed(() => reduceMotion.value || osPrefersReduced.value);

  return {
    reduceMotion,
    isMotionReduced,
    booting,
    introKey,
    initializeMotion,
    setReduceMotion,
    toggleReduceMotion,
    replayIntro,
  };
}

/**
 * Detects numeric locale style ('es-CO' uses '.' thousands & ',' decimals;
 * 'en-US' uses ',' thousands & '.' decimals) from a sample text or locale string.
 */
export function detectNumberLocale(sampleOrLocale?: string): 'es-CO' | 'en-US' {
  if (!sampleOrLocale) return 'es-CO';
  const s = sampleOrLocale.trim();
  if (/^es\b/i.test(s)) return 'es-CO';
  if (/^en\b/i.test(s)) return 'en-US';
  // Heuristic on formatted numeric text: e.g. "1.234,5" -> es-CO; "1,234.5" -> en-US
  if (/\d\.\d{3}(?:,\d+)?\b/.test(s) || /\d,\d+\s*%?$/.test(s)) return 'es-CO';
  if (/\d,\d{3}(?:\.\d+)?\b/.test(s)) return 'en-US';
  return 'es-CO';
}

export function formatCountNumber(
  value: number,
  locale: 'es-CO' | 'en-US' = 'es-CO',
  decimals = 0
): string {
  return value.toLocaleString(locale, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

/**
 * Animates ONLY the target Text node inside `container`, never setting
 * `container.textContent` (which would wipe child `<span>` badges like "(70,9 %)").
 */
export function animateTextNodeNumber(
  container: HTMLElement | null,
  targetValue: number,
  options: {
    duration?: number;
    delay?: number;
    locale?: string;
    decimals?: number;
    prefix?: string;
    suffix?: string;
  } = {}
): () => void {
  if (!container) return () => {};

  const {
    duration = 1100,
    delay = 0,
    locale,
    decimals = 0,
    prefix = '',
    suffix = '',
  } = options;

  // Locate the first direct Text node (or create one at the start without touching child elements).
  let textNode: Text | null = null;
  for (let i = 0; i < container.childNodes.length; i++) {
    const node = container.childNodes[i];
    if (node.nodeType === Node.TEXT_NODE) {
      textNode = node as Text;
      break;
    }
  }
  if (!textNode) {
    textNode = document.createTextNode('');
    container.insertBefore(textNode, container.firstChild);
  }

  const resolvedLocale = detectNumberLocale(locale || textNode.nodeValue || '');
  const render = (val: number) => {
    const num = decimals > 0 ? val : Math.round(val);
    textNode!.nodeValue = `${prefix}${formatCountNumber(num, resolvedLocale, decimals)}${suffix}`;
  };

  const reduced =
    typeof window === 'undefined' ||
    typeof requestAnimationFrame === 'undefined' ||
    reduceMotion.value ||
    readStoredReduceMotion() ||
    !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ||
    (typeof document !== 'undefined' && document.documentElement.dataset.motion === 'reduced');

  if (reduced || duration <= 0) {
    render(targetValue);
    return () => {};
  }

  let raf = 0;
  let start = 0;
  const from = 0;
  const easeOutQuart = (t: number) => 1 - Math.pow(1 - t, 4);

  render(from);
  const tick = (now: number) => {
    if (!start) start = now;
    const elapsed = now - start - delay;
    if (elapsed < 0) {
      raf = requestAnimationFrame(tick);
      return;
    }
    const progress = Math.min(1, elapsed / duration);
    render(from + (targetValue - from) * easeOutQuart(progress));
    if (progress < 1) {
      raf = requestAnimationFrame(tick);
    }
  };
  raf = requestAnimationFrame(tick);

  return () => cancelAnimationFrame(raf);
}
