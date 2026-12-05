// src/shared/config/v14-navigation.ts
//
// Central navigation registry for the Dashboard v14 shell (Top Pill Bar,
// Side Icon Rail, Mobile Floating Dock, and Ctrl+K Command Palette).
//
// How to add a new module to the menu:
// 1. Add its translation key to `locales/content/{en,es}/10-layout.json`.
// 2. Append an item to `buildV14Modules()` below with `id`, `labelKey`, `to`,
//    `icon`, `surfaces` ('topbar', 'rail', 'mobile'), and an optional `visible` gate.

export type V14NavIcon =
  | 'sun'
  | 'moon'
  | 'monitor'
  | 'category'
  | 'clock'
  | 'mail'
  | 'globe'
  | 'layers'
  | 'card'
  | 'user'
  | 'gear'
  | 'help'
  | 'chat'
  | 'logout'
  | 'search'
  | 'bell'
  | 'shield'
  | 'key'
  | 'lock'
  | 'plus'
  | 'check'
  | 'close'
  | 'arrowRight'
  | 'arrowUp'
  | 'arrowDown'
  | 'chevDown'
  | 'replay'
  | 'sparkle'
  | 'copy'
  | 'eye'
  | 'trash'
  | 'external';

export type V14Surface = 'topbar' | 'rail' | 'mobile';

export interface V14ModuleContext {
  authenticated: boolean;
  awaitingMfa: boolean;
  domainsEnabled: boolean;
  incomingEnabled: boolean;
  orgsEnabled: boolean;
  billingEnabled: boolean;
  isOwner: boolean;
  isColonel: boolean;
  isCustomDomain: boolean;
  receiptsCount?: number | null;
  domainsCount?: number | null;
}

export interface V14ModuleItem {
  id: string;
  labelKey: string;
  to: string;
  href?: string;
  icon: V14NavIcon;
  surfaces: V14Surface[];
  badge?: number | null;
  match: (path: string) => boolean;
  visible: boolean;
}

export function buildV14Modules(ctx: V14ModuleContext): V14ModuleItem[] {
  if (!ctx.authenticated || ctx.awaitingMfa) {
    const guestItems: V14ModuleItem[] = [
      {
        id: 'home',
        labelKey: 'web.COMMON.title_home',
        to: '/',
        icon: 'lock',
        surfaces: ['topbar', 'mobile'],
        match: (p) => p === '/',
        visible: true,
      },
      {
        id: 'incoming',
        labelKey: 'web.v14.nav_incoming',
        to: '/incoming',
        icon: 'mail',
        surfaces: ['topbar', 'mobile'],
        match: (p) => p.startsWith('/incoming'),
        visible: ctx.incomingEnabled && !ctx.isCustomDomain,
      },
      {
        id: 'help',
        labelKey: 'web.TITLES.help',
        to: '/help',
        icon: 'help',
        surfaces: ['topbar'],
        match: (p) => p.startsWith('/help'),
        visible: !ctx.isCustomDomain,
      },
    ];
    return guestItems.filter((m) => m.visible);
  }

  const items: V14ModuleItem[] = [
    {
      id: 'overview',
      labelKey: 'web.v14.nav_overview',
      to: '/dashboard',
      icon: 'category',
      surfaces: ['topbar', 'rail', 'mobile'],
      match: (p) => p === '/' || p === '/dashboard',
      visible: true,
    },
    {
      id: 'recent',
      labelKey: 'web.v14.nav_recent',
      to: '/recent',
      icon: 'clock',
      surfaces: ['topbar', 'rail', 'mobile'],
      badge: ctx.receiptsCount && ctx.receiptsCount > 0 ? ctx.receiptsCount : null,
      match: (p) => p.startsWith('/recent') || p.startsWith('/receipt/'),
      visible: true,
    },
    {
      id: 'incoming',
      labelKey: 'web.v14.nav_incoming',
      to: '/incoming',
      icon: 'mail',
      surfaces: ['topbar', 'rail', 'mobile'],
      match: (p) => p.startsWith('/incoming'),
      visible: ctx.incomingEnabled,
    },
    {
      id: 'domains',
      labelKey: 'web.v14.nav_domains',
      to: '/domains',
      icon: 'globe',
      surfaces: ['topbar', 'rail', 'mobile'],
      badge: ctx.domainsCount && ctx.domainsCount > 0 ? ctx.domainsCount : null,
      match: (p) => p.startsWith('/domains') || /^\/org\/[^/]+\/domains(\/|$)/.test(p),
      visible: ctx.domainsEnabled,
    },
    {
      id: 'organizations',
      labelKey: 'web.v14.nav_organizations',
      to: '/orgs',
      icon: 'layers',
      surfaces: ['topbar', 'rail'],
      match: (p) =>
        p.startsWith('/orgs') ||
        (/^\/org\/[^/]+/.test(p) && !/^\/org\/[^/]+\/domains(\/|$)/.test(p)),
      visible: ctx.orgsEnabled && !ctx.isCustomDomain,
    },
    {
      id: 'billing',
      labelKey: 'web.navigation.billing',
      to: '/billing',
      icon: 'card',
      surfaces: ['topbar', 'rail'],
      match: (p) => p.startsWith('/billing'),
      visible: ctx.billingEnabled && ctx.isOwner && !ctx.isCustomDomain,
    },
    {
      id: 'account',
      labelKey: 'web.TITLES.account',
      to: '/account',
      icon: 'user',
      surfaces: ['topbar', 'rail', 'mobile'],
      match: (p) => p === '/account' || p.startsWith('/account/region'),
      visible: true,
    },
    {
      id: 'settings',
      labelKey: 'web.v14.nav_settings',
      to: '/account/settings/profile/preferences',
      icon: 'gear',
      surfaces: ['rail'],
      match: (p) => p.startsWith('/account/settings'),
      visible: true,
    },
  ];

  return items.filter((m) => m.visible);
}

/**
 * Persists the last sliding indicator geometry per group key in memory +
 * sessionStorage so page-to-page navigations start from the previous pill's
 * position and glide smoothly to the new active pill.
 */
const indicatorMemory = new Map<string, { x: number; y: number; w: number; h: number }>();

export function readIndicatorSnapshot(
  groupKey: string
): { x: number; y: number; w: number; h: number } | null {
  if (indicatorMemory.has(groupKey)) {
    return indicatorMemory.get(groupKey)!;
  }
  try {
    if (typeof sessionStorage === 'undefined') return null;
    const raw = sessionStorage.getItem(`v14-ind:${groupKey}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed?.x === 'number' && typeof parsed?.w === 'number') {
      indicatorMemory.set(groupKey, parsed);
      return parsed;
    }
  } catch {
    /* ignore */
  }
  return null;
}

export function writeIndicatorSnapshot(
  groupKey: string,
  rect: { x: number; y: number; w: number; h: number }
): void {
  indicatorMemory.set(groupKey, rect);
  try {
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(`v14-ind:${groupKey}`, JSON.stringify(rect));
    }
  } catch {
    /* ignore */
  }
}
