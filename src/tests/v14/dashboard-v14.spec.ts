// src/tests/v14/dashboard-v14.spec.ts

import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import SsoButton from '@/apps/session/components/SsoButton.vue';
import BrandMark from '@/shared/components/logos/BrandMark.vue';
import V14CountUp from '@/shared/components/v14/V14CountUp.vue';
import V14SideRail from '@/shared/components/v14/V14SideRail.vue';
import { animateTextNodeNumber, detectNumberLocale } from '@/shared/composables/useMotion';
import {
  buildV14Modules,
  readIndicatorSnapshot,
  writeIndicatorSnapshot,
} from '@/shared/config/v14-navigation';
import { createTestingPinia } from '@pinia/testing';
import { createTestI18n } from '@tests/setup';
import { mount } from '@vue/test-utils';
import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('vue-router', () => ({
  useRoute: () => ({ path: '/dashboard', query: {}, params: {} }),
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  RouterLink: {
    name: 'RouterLink',
    props: ['to'],
    template: '<a :href="to"><slot /></a>',
  },
}));

vi.mock('@/shared/composables/useAuth', () => ({
  useAuth: () => ({ logout: vi.fn() }),
}));

const i18n = createTestI18n();

describe('Dashboard v14 — CSP, Theme Script, Brand Logos, Google SSO & Motion Contracts', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
  });

  describe('1. Strict CSP & Pre-Paint Theme Script in Rhales Templates', () => {
    const templates = ['index.rue', 'admin.rue', 'error.rue'];

    it.each(templates)(
      '%s loads external /dist/theme-init.js synchronously in <head> BEFORE partials/head and has zero inline JS',
      (filename) => {
        const filePath = resolve(process.cwd(), 'apps/web/core/templates', filename);
        const content = readFileSync(filePath, 'utf8');
        const templateSection = content.split('<template>')[1] ?? content;

        const themeScriptIdx = templateSection.indexOf('src="/dist/theme-init.js"');
        const partialsHeadIdx = templateSection.indexOf('{{> partials/head}}');

        expect(themeScriptIdx).toBeGreaterThan(-1);
        expect(partialsHeadIdx).toBeGreaterThan(-1);
        expect(themeScriptIdx).toBeLessThan(partialsHeadIdx);

        // Zero inline <script> blocks (every <script> tag must have a src= attribute)
        const scriptTags = templateSection.match(/<script\b[^>]*>/gi) ?? [];
        for (const tag of scriptTags) {
          expect(tag).toMatch(/\bsrc=/i);
        }

        // Zero inline event handlers
        expect(templateSection).not.toMatch(/\bonclick\s*=/i);
      }
    );
  });

  describe('2. CSS Safety Rules (color-scheme & animation-fill-mode: backwards)', () => {
    const v14Css = readFileSync(resolve(process.cwd(), 'src/assets/v14-design.css'), 'utf8');

    it('declares color-scheme: light on :root and color-scheme: dark on dark theme', () => {
      expect(v14Css).toContain('color-scheme: light;');
      expect(v14Css).toContain('color-scheme: dark;');
    });

    it('never uses animation-fill-mode: both anywhere in v14-design.css', () => {
      // Match actual CSS declarations or animation shorthands ending in `both`
      expect(v14Css).not.toMatch(/animation-fill-mode\s*:\s*both/i);
      expect(v14Css).not.toMatch(/animation\s*:[^;]*\bboth\b/i);
    });

    it('positions every sliding-indicator container with position: relative', () => {
      expect(v14Css).toMatch(/\.v14-nav\s*\{[^}]*position:\s*relative/s);
      expect(v14Css).toMatch(/\.v14-rail-group\s*\{[^}]*position:\s*relative/s);
      expect(v14Css).toMatch(/\.v14-seg\s*\{[^}]*position:\s*relative/s);
    });
  });

  describe('3. GoDatalize Official Light & Dark Logos (BrandMark)', () => {
    it('renders color logo for light mode and white logo (data-testid="logo-dark") for dark mode', () => {
      const wrapper = mount(BrandMark, {
        props: {
          logoUri: '/brand-logo.svg',
          logoDarkUri: '/brand-logo-dark.svg',
          alt: 'GoDatalize',
        },
      });

      const imgs = wrapper.findAll('img');
      expect(imgs).toHaveLength(2);
      expect(imgs[0].attributes('src')).toBe('/brand-logo.svg');
      expect(imgs[0].classes()).toContain('dark:hidden');

      const darkLogo = wrapper.find('[data-testid="logo-dark"]');
      expect(darkLogo.exists()).toBe(true);
      expect(darkLogo.attributes('src')).toBe('/brand-logo-dark.svg');
      expect(darkLogo.classes()).toContain('dark:block');
    });
  });

  describe('4. Official Google SSO Button Preservation', () => {
    it('renders official 4-color Google mark and .v14-sso-google class when provider is Google', () => {
      const wrapper = mount(SsoButton, {
        props: {
          routeName: 'google_oauth2',
          displayName: 'Google',
        },
        global: {
          plugins: [i18n, createTestingPinia({ createSpy: vi.fn })],
        },
      });

      const btn = wrapper.find('[data-testid="sso-button"]');
      expect(btn.classes()).toContain('v14-sso-google');

      const googleMark = wrapper.find('[data-testid="sso-google-mark"]');
      expect(googleMark.exists()).toBe(true);
      const svgHtml = googleMark.html();
      expect(svgHtml).toContain('#4285F4');
      expect(svgHtml).toContain('#34A853');
      expect(svgHtml).toContain('#FBBC05');
      expect(svgHtml).toContain('#EA4335');
    });

    it('uses standard .v14-btn styling for non-Google OIDC providers', () => {
      const wrapper = mount(SsoButton, {
        props: {
          routeName: 'oidc',
          displayName: 'Okta',
        },
        global: {
          plugins: [i18n, createTestingPinia({ createSpy: vi.fn })],
        },
      });

      const btn = wrapper.find('[data-testid="sso-button"]');
      expect(btn.classes()).toContain('v14-btn');
      expect(btn.classes()).not.toContain('v14-sso-google');
      expect(wrapper.find('[data-testid="sso-google-mark"]').exists()).toBe(false);
    });
  });

  describe('5. Safe Text-Node Number Counter (preserves child spans & es-CO / en-US formats)', () => {
    it('detects es-CO and en-US number formats accurately', () => {
      expect(detectNumberLocale('1.234,5')).toBe('es-CO');
      expect(detectNumberLocale('70,9')).toBe('es-CO');
      expect(detectNumberLocale('1,234.50')).toBe('en-US');
    });

    it('updates ONLY the direct text node and preserves child <span> elements', () => {
      localStorage.setItem('godatalize-motion', 'reduced');
      const host = document.createElement('div');
      const numNode = document.createTextNode('0');
      const childSpan = document.createElement('span');
      childSpan.className = 'pct-badge';
      childSpan.textContent = ' (70,9 %)';
      host.appendChild(numNode);
      host.appendChild(childSpan);

      animateTextNodeNumber(host, 1250, { locale: 'es-CO' });

      // Child span MUST remain intact in the DOM!
      expect(host.querySelector('.pct-badge')).toBe(childSpan);
      expect(host.querySelector('.pct-badge')?.textContent).toBe(' (70,9 %)');
      expect(numNode.nodeValue).toMatch(/1\.?250/);
    });

    it('renders V14CountUp with inner slot content preserved', () => {
      localStorage.setItem('godatalize-motion', 'reduced');
      const wrapper = mount(V14CountUp, {
        props: { value: 42 },
        slots: {
          default: '<span class="inner-suffix"> (100 %)</span>',
        },
        global: { plugins: [i18n] },
      });

      expect(wrapper.find('.inner-suffix').exists()).toBe(true);
      expect(wrapper.find('.inner-suffix').text()).toBe('(100 %)');
      expect(wrapper.text()).toContain('42');
    });
  });

  describe('6. Side Rail 3-Way Theme Selector & Module Registry', () => {
    it('renders Claro, Oscuro, and El del PC buttons in V14SideRail and updates preference', async () => {
      const modules = buildV14Modules({
        authenticated: true,
        domainsEnabled: true,
        incomingEnabled: true,
        orgsEnabled: true,
        billingEnabled: true,
        isOwner: true,
        isColonel: true,
        receiptsCount: 5,
        domainsCount: 2,
      });

      const wrapper = mount(V14SideRail, {
        props: { modules, authenticated: true },
        global: { plugins: [i18n, createTestingPinia({ createSpy: vi.fn })] },
      });

      const lightBtn = wrapper.find('[data-testid="rail-theme-light"]');
      const darkBtn = wrapper.find('[data-testid="rail-theme-dark"]');
      const autoBtn = wrapper.find('[data-testid="rail-theme-auto"]');

      expect(lightBtn.exists()).toBe(true);
      expect(darkBtn.exists()).toBe(true);
      expect(autoBtn.exists()).toBe(true);

      await darkBtn.trigger('click');
      expect(localStorage.getItem('restMode')).toBe('true');

      await autoBtn.trigger('click');
      expect(localStorage.getItem('restMode')).toBe('auto');
    });

    it('persists and restores sliding indicator snapshots across navigations', () => {
      writeIndicatorSnapshot('top-nav', { x: 120, y: 0, w: 88, h: 44 });
      expect(readIndicatorSnapshot('top-nav')).toEqual({ x: 120, y: 0, w: 88, h: 44 });
    });
  });
});
