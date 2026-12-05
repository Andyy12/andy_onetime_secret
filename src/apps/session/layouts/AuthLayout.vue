<!-- src/apps/session/layouts/AuthLayout.vue -->

<script setup lang="ts">
import TransactionalFooter from '@/shared/components/layout/TransactionalFooter.vue';
import TransactionalHeader from '@/shared/components/layout/TransactionalHeader.vue';
import BrandMark from '@/shared/components/logos/BrandMark.vue';
import DefaultLogo from '@/shared/components/logos/DefaultLogo.vue';
import V14Icon from '@/shared/components/v14/V14Icon.vue';
import V14Shell from '@/shared/components/v14/V14Shell.vue';
import { useTheme, type ThemePreference } from '@/shared/composables/useTheme';
import BaseLayout from '@/shared/layouts/BaseLayout.vue';
import { useProductIdentity } from '@/shared/stores/identityStore';
import type { LayoutProps } from '@/types/ui/layouts';
import { elementCenter } from '@/shared/utils/themeTransition';
import { storeToRefs } from 'pinia';
import { computed } from 'vue';
import { useI18n } from 'vue-i18n';

const props = withDefaults(defineProps<LayoutProps>(), {
  displayMasthead: false,
  displayNavigation: false,
  displayFooterLinks: false,
  displayFeedback: false,
  displayVersion: true,
  displayToggles: true,
  displayPoweredBy: true,
});

const { t } = useI18n();
const { themePreference, setThemePreference } = useTheme();
const identityStore = useProductIdentity();
const {
  logoSource,
  logoDarkSource,
  productName,
  displayName,
  showPlatformIdentity,
  isCustom,
} = storeToRefs(identityStore);

const isVueLogo = computed(() => logoSource.value.endsWith('.vue'));

const selectTheme = (mode: ThemePreference, event: MouseEvent) => {
  setThemePreference(mode, elementCenter(event.currentTarget as HTMLElement));
};

const mainClasses = computed(() => {
  const base = 'container mx-auto flex min-w-[320px] max-w-2xl flex-1 flex-col px-4 justify-start';
  return props.displayMasthead ? `${base} py-6` : `${base} pt-4 pb-8`;
});
</script>

<template>
  <BaseLayout v-bind="props">
    <template #main>
      <V14Shell :show-rail="false" :show-context-bar="false" :public-width="true">
        <template #topbar="{ modules }">
          <TransactionalHeader v-if="displayMasthead" v-bind="props" :v14-modules="modules" />

          <!-- Minimal Auth Topbar: Brand Pill + 3-way Liquid Theme Selector -->
          <div v-else class="v14-topbar justify-between">
            <router-link
              to="/"
              class="v14-pill v14-brand-pill"
              data-testid="auth-brand-link"
              :aria-label="t('web.layout.return_to_home_page')">
              <DefaultLogo v-if="isVueLogo" :size="36" href="/" :is-user-present="false" />
              <template v-else>
                <span class="v14-brand-mark flex items-center">
                  <BrandMark
                    :logo-uri="logoSource"
                    :logo-dark-uri="logoDarkSource"
                    :alt="showPlatformIdentity ? productName : displayName"
                    img-class="h-7 w-auto object-contain" />
                </span>
                <span
                  v-if="showPlatformIdentity && !isCustom"
                  class="v14-brand-word flex items-center gap-3">
                  <span class="h-5 w-px" style="background: var(--line-2)" aria-hidden="true"></span>
                  <span class="font-brand text-lg font-semibold leading-tight" style="color: var(--ink-2)">
                    {{ productName }}
                  </span>
                </span>
              </template>
            </router-link>

            <div
              class="v14-pill gap-1 px-1.5"
              role="radiogroup"
              :aria-label="t('web.COMMON.theme')"
              data-testid="auth-theme-selector">
              <button
                type="button"
                role="radio"
                :aria-checked="themePreference === 'light'"
                data-testid="auth-theme-light"
                class="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors"
                :style="themePreference === 'light' ? { background: 'var(--solid)', color: 'var(--on-solid)' } : { color: 'var(--muted)' }"
                @click="selectTheme('light', $event)">
                <V14Icon name="sun" :size="15" />
                <span class="hidden sm:inline">{{ t('web.COMMON.theme_light') }}</span>
              </button>
              <button
                type="button"
                role="radio"
                :aria-checked="themePreference === 'dark'"
                data-testid="auth-theme-dark"
                class="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors"
                :style="themePreference === 'dark' ? { background: 'var(--solid)', color: 'var(--on-solid)' } : { color: 'var(--muted)' }"
                @click="selectTheme('dark', $event)">
                <V14Icon name="moon" :size="15" />
                <span class="hidden sm:inline">{{ t('web.COMMON.theme_dark') }}</span>
              </button>
              <button
                type="button"
                role="radio"
                :aria-checked="themePreference === 'auto'"
                data-testid="auth-theme-auto"
                class="inline-flex h-9 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors"
                :style="themePreference === 'auto' ? { background: 'var(--solid)', color: 'var(--on-solid)' } : { color: 'var(--muted)' }"
                @click="selectTheme('auto', $event)">
                <V14Icon name="monitor" :size="15" />
                <span class="hidden sm:inline">{{ t('web.COMMON.theme_auto') }}</span>
              </button>
            </div>
          </div>
        </template>

        <template #default>
          <main :class="mainClasses" data-test-id="auth-layout-main">
            <slot></slot>
          </main>
        </template>

        <template #footer>
          <TransactionalFooter v-bind="props" />
        </template>
      </V14Shell>
    </template>
  </BaseLayout>
</template>
