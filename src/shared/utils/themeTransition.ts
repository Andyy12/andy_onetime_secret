// src/shared/utils/themeTransition.ts
//
// Liquid theme switch from Dashboard v14 — the new theme spills out of the
// clicked toggle as an organic, wobbling Catmull-Rom spline blob over the
// View Transitions API, falling back to a soft color cross-fade when
// View Transitions are unavailable or reduced motion is enabled.

const POINTS = 10;
const FRAMES = 30;
const WOBBLE = 0.24;

export interface ThemeOrigin {
  x: number;
  y: number;
}

const easeInOut = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/** Catmull-Rom closed spline through `pts`, serialized as cubic Bézier commands. */
export function smoothClosedPath(pts: [number, number][]): string {
  const n = pts.length;
  const f = (v: number) => v.toFixed(1);
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const c1x = p1[0] + (p2[0] - p0[0]) / 6;
    const c1y = p1[1] + (p2[1] - p0[1]) / 6;
    const c2x = p2[0] - (p3[0] - p1[0]) / 6;
    const c2y = p2[1] - (p3[1] - p1[1]) / 6;
    d += ` C ${f(c1x)} ${f(c1y)} ${f(c2x)} ${f(c2y)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return `${d} Z`;
}

export function blobFrames(x: number, y: number, w: number, h: number): Keyframe[] {
  const far = Math.max(
    Math.hypot(x, y),
    Math.hypot(w - x, y),
    Math.hypot(x, h - y),
    Math.hypot(w - x, h - y)
  );
  // Ensure the smallest lobe clears the farthest viewport corner on the final frame.
  const R = far / (1 - WOBBLE) + 60;
  const phase = Array.from({ length: POINTS }, () => Math.random() * Math.PI * 2);
  const spin = Math.random() * Math.PI * 2;

  const frames: Keyframe[] = [];
  for (let s = 0; s <= FRAMES; s++) {
    const p = s / FRAMES;
    const r = Math.max(2, R * easeInOut(p));
    const t = p * Math.PI * 2.2;
    const pts: [number, number][] = [];
    for (let i = 0; i < POINTS; i++) {
      const a = (i / POINTS) * Math.PI * 2 + spin + p * 0.9;
      const k =
        1 +
        WOBBLE *
          (0.55 * Math.sin(2 * a + phase[i] + t) +
            0.3 * Math.sin(3 * a - t * 1.4 + phase[(i + 3) % POINTS]) +
            0.15 * Math.sin(5 * a + t * 0.7));
      pts.push([x + Math.cos(a) * r * k, y + Math.sin(a) * r * k]);
    }
    frames.push({ clipPath: `path("${smoothClosedPath(pts)}")` });
  }
  return frames;
}

export function isReducedMotionActive(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return true;
  const mediaReduced = !!window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
  const attrReduced = document.documentElement.dataset.motion === 'reduced';
  return mediaReduced || attrReduced;
}

export function elementCenter(el: Element | null | undefined): ThemeOrigin | undefined {
  if (!el || typeof el.getBoundingClientRect !== 'function') return undefined;
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
}

type ViewTransitionDoc = Document & {
  startViewTransition?: (callback: () => void) => {
    ready: Promise<void>;
    finished: Promise<void>;
  };
};

/**
 * Runs `apply` inside a liquid reveal centered on `(x, y)`.
 * Callers MUST persist preferences synchronously BEFORE calling `liquidSwitch`
 * so navigating away mid-transition never loses the user's choice.
 */
export function liquidSwitch(
  origin: ThemeOrigin | undefined,
  apply: () => void
): void {
  if (typeof document === 'undefined' || typeof window === 'undefined') {
    apply();
    return;
  }

  const root = document.documentElement;
  const doc = document as ViewTransitionDoc;

  // When no explicit click origin is passed (e.g. programmatic toggle in unit tests)
  // or View Transitions / motion are disabled, apply synchronously with soft fade.
  if (!origin || typeof doc.startViewTransition !== 'function' || isReducedMotionActive()) {
    if (origin && !isReducedMotionActive()) {
      root.classList.add('theme-fade');
      window.setTimeout(() => root.classList.remove('theme-fade'), 600);
    }
    apply();
    return;
  }

  const x = origin.x ?? window.innerWidth / 2;
  const y = origin.y ?? 0;

  root.classList.add('liquid-switching');
  try {
    const vt = doc.startViewTransition(() => {
      apply();
    });
    vt.ready
      .then(() => {
        root.animate(blobFrames(x, y, window.innerWidth, window.innerHeight), {
          duration: 1150,
          easing: 'linear',
          pseudoElement: '::view-transition-new(root)',
        });
      })
      .catch(() => {});
    vt.finished.finally(() => {
      root.classList.remove('liquid-switching');
    });
  } catch {
    root.classList.remove('liquid-switching');
    apply();
  }
}
