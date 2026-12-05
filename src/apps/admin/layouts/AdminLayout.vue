<!-- src/apps/admin/layouts/AdminLayout.vue -->

<script setup lang="ts">
  import OIcon from '@/shared/components/icons/OIcon.vue';
  import BrandMark from '@/shared/components/logos/BrandMark.vue';
  import V14Icon from '@/shared/components/v14/V14Icon.vue';
  import { useTheme, type ThemePreference } from '@/shared/composables/useTheme';
  import { useProductIdentity } from '@/shared/stores/identityStore';
  import { elementCenter } from '@/shared/utils/themeTransition';
  import { isColorValue } from '@/utils/color-utils';
  import { storeToRefs } from 'pinia';
  import { computed, onMounted } from 'vue';
  import { useI18n } from 'vue-i18n';
  import { useRoute } from 'vue-router';

  import { CONSOLE_GROUPS, CONSOLE_SECTIONS } from '../sections';

  defineOptions({ inheritAttrs: false });

  const { t } = useI18n();
  const route = useRoute();
  const { isDarkMode, themePreference, setThemePreference, toggleDarkMode, initializeTheme } = useTheme();

  onMounted(initializeTheme);

  const identityStore = useProductIdentity();
  const { logoSource, logoDarkSource, productName } = storeToRefs(identityStore);

  const accentColorClass = computed(() => {
    const currentColor = identityStore.primaryColor;
    if (isColorValue(currentColor)) return '';
    return currentColor || 'bg-brandcomp-500';
  });
  const accentColorStyle = computed(() => {
    const currentColor = identityStore.primaryColor;
    return isColorValue(currentColor) ? { backgroundColor: currentColor } : {};
  });

  const navBands = computed(() =>
    CONSOLE_GROUPS.map((band) => ({
      ...band,
      sections: CONSOLE_SECTIONS.filter((s) => s.group === band.key && !s.hide),
    })).filter((band) => band.sections.length > 0)
  );

  const selectTheme = (pref: ThemePreference, event: MouseEvent) => {
    setThemePreference(pref, elementCenter(event.currentTarget as HTMLElement));
  };

  const handleToggleTheme = (event: MouseEvent) => {
    toggleDarkMode(elementCenter(event.currentTarget as HTMLElement));
  };
</script>

<template>
  <div
    class="min-h-screen py-3 px-2 sm:px-4"
    style="background: var(--page); color: var(--ink)">
    <div
      class="fixed top-0 left-0 z-50 h-1 w-full"
      :class="accentColorClass"
      :style="accentColorStyle"></div>

    <div
      class="mx-auto flex min-h-[calc(100vh-24px)] max-w-[1440px] overflow-hidden rounded-[28px] shadow-sm lg:rounded-[36px]"
      style="background: var(--shell); border: 1px solid var(--line)">
      <!-- Persistent left navigation rail in Dashboard v14 card aesthetic -->
      <aside
        class="hidden w-64 shrink-0 flex-col m-3 mr-0 rounded-[22px] md:flex"
        style="background: var(--card); border: 1px solid var(--line); box-shadow: var(--shadow-card)">
        <a
          href="/"
          class="group flex h-16 items-center gap-3 px-5 transition-colors"
          style="border-bottom: 1px solid var(--line)"
          :aria-label="t('web.colonel.backToSite')"
          data-testid="admin-masthead-home">
          <BrandMark
            :logo-uri="logoSource"
            :logo-dark-uri="logoDarkSource"
            :alt="productName"
            img-class="h-7 w-auto object-contain group-hover:hidden">
            <template #fallback>
              <span
                class="flex size-9 shrink-0 items-center justify-center rounded-xl text-white shadow-sm transition-colors group-hover:hidden"
                style="background: var(--marca-teal)">
                <OIcon collection="heroicons" name="shield-check" size="5" />
              </span>
            </template>
          </BrandMark>

          <span
            class="hidden size-9 shrink-0 items-center justify-center rounded-xl transition-colors group-hover:flex"
            style="background: var(--solid); color: var(--on-solid)">
            <OIcon collection="heroicons" name="arrow-left" size="5" />
          </span>

          <span class="flex flex-col leading-none group-hover:hidden">
            <span class="font-brand text-sm font-bold tracking-tight" style="color: var(--ink)">
              {{ t('web.colonel.admin') }}
            </span>
            <span
              class="mt-1 font-mono text-[10px] font-semibold tracking-[0.16em] uppercase"
              style="color: var(--muted)">
              {{ t('web.colonel.nav.consoleTag') }}
            </span>
          </span>

          <span
            class="hidden font-brand text-sm font-bold tracking-tight group-hover:inline"
            style="color: var(--ink)">
            {{ t('web.colonel.backToSite') }}
          </span>
        </a>

        <nav
          class="flex-1 overflow-y-auto px-3 pb-4"
          :aria-label="t('web.colonel.admin')">
          <template v-for="band in navBands" :key="band.key">
            <p
              v-if="band.labelKey"
              class="px-3 pt-5 pb-1.5 font-mono text-[10px] font-semibold tracking-[0.15em] uppercase first:pt-4"
              style="color: var(--muted)">
              {{ t(band.labelKey) }}
            </p>
            <div v-else class="pt-3"></div>

            <div class="space-y-1">
              <router-link
                v-for="section in band.sections"
                :key="section.key"
                :to="section.to!"
                class="group relative flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-all"
                :style="
                  route.path === section.to
                    ? { background: 'var(--solid)', color: 'var(--on-solid)' }
                    : { color: 'var(--muted)' }
                ">
                <OIcon
                  collection="heroicons"
                  :name="section.icon"
                  size="5"
                  :style="
                    route.path === section.to
                      ? { color: 'var(--acento-2)' }
                      : { color: 'var(--muted)' }
                  " />
                <span class="truncate">{{ t(section.labelKey) }}</span>
              </router-link>
            </div>
          </template>
        </nav>

        <a
          href="/"
          class="flex shrink-0 items-center gap-1.5 px-5 py-3.5 text-xs font-medium transition-colors"
          style="border-top: 1px solid var(--line); color: var(--muted)"
          data-testid="admin-back-to-site">
          <OIcon collection="heroicons" name="arrow-left" size="4" />
          {{ t('web.colonel.backToSite') }}
        </a>
      </aside>

      <!-- Main column -->
      <div class="flex min-w-0 flex-1 flex-col p-3 sm:p-5">
        <header
          class="v14-pill flex h-14 w-full items-center justify-between px-4 sm:px-6">
          <nav
            class="flex min-w-0 items-center gap-1.5 text-sm"
            :aria-label="t('web.colonel.admin')">
            <router-link
              to="/colonel"
              class="shrink-0 rounded font-brand text-xs font-semibold tracking-wider uppercase"
              style="color: var(--muted)">
              {{ t('web.colonel.admin') }}
            </router-link>
            <template v-if="route.meta.title && route.path !== '/colonel'">
              <OIcon
                collection="heroicons"
                name="chevron-right"
                size="4"
                class="shrink-0"
                style="color: var(--faint)"
                aria-hidden="true" />
              <span
                class="truncate font-medium"
                style="color: var(--ink)"
                aria-current="page">
                {{ t(route.meta.title as string) }}
              </span>
            </template>
          </nav>

          <div class="flex items-center gap-2">
            <!-- 3-way Theme Segmented Pill (Claro / Oscuro / El del PC) -->
            <div
              class="hidden items-center gap-1 rounded-full p-1 sm:flex"
              style="background: var(--soft)"
              role="group"
              :aria-label="t('web.v14.theme_section')">
              <button
                type="button"
                class="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors"
                :style="themePreference === 'light' ? { background: 'var(--solid)', color: 'var(--on-solid)' } : { color: 'var(--muted)' }"
                :aria-pressed="themePreference === 'light'"
                @click="selectTheme('light', $event)">
                <V14Icon name="sun" :size="13" />
                <span>{{ t('web.COMMON.theme_light') }}</span>
              </button>
              <button
                type="button"
                class="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors"
                :style="themePreference === 'dark' ? { background: 'var(--solid)', color: 'var(--on-solid)' } : { color: 'var(--muted)' }"
                :aria-pressed="themePreference === 'dark'"
                @click="selectTheme('dark', $event)">
                <V14Icon name="moon" :size="13" />
                <span>{{ t('web.COMMON.theme_dark') }}</span>
              </button>
              <button
                type="button"
                class="inline-flex h-7 items-center gap-1 rounded-full px-2.5 text-xs font-medium transition-colors"
                :style="themePreference === 'auto' ? { background: 'var(--solid)', color: 'var(--on-solid)' } : { color: 'var(--muted)' }"
                :aria-pressed="themePreference === 'auto'"
                @click="selectTheme('auto', $event)">
                <V14Icon name="monitor" :size="13" />
                <span>{{ t('web.COMMON.theme_auto') }}</span>
              </button>
            </div>

            <button
              type="button"
              class="v14-tool sm:hidden"
              :aria-label="t('web.layout.toggle_dark_mode')"
              :aria-pressed="isDarkMode"
              @click="handleToggleTheme">
              <OIcon
                collection="heroicons"
                name="light-bulb"
                :class="isDarkMode ? 'text-brand-400' : ''"
                size="5" />
            </button>
          </div>
        </header>

        <main class="flex-1 overflow-x-auto pt-5 sm:pt-6">
          <slot></slot>
        </main>
      </div>
    </div>
  </div>
</template>
