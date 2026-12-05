<!-- src/shared/components/modals/settings/GeneralTab.vue -->

<script setup lang="ts">
import OIcon from '@/shared/components/icons/OIcon.vue';
import LanguageToggle from '@/shared/components/ui/LanguageToggle.vue';
import V14Icon from '@/shared/components/v14/V14Icon.vue';
import { useMotion } from '@/shared/composables/useMotion';
import { useTheme, type ThemePreference } from '@/shared/composables/useTheme';
import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
import { elementCenter } from '@/shared/utils/themeTransition';
import { storeToRefs } from 'pinia';
import { ref } from 'vue';
import { useI18n } from 'vue-i18n';

const { t } = useI18n();

const bootstrapStore = useBootstrapStore();
const { i18n_enabled } = storeToRefs(bootstrapStore);

const isLoading = ref(false);

const emit = defineEmits<{
  (e: 'close'): void;
  (e: 'menuToggled'): void;
}>();

const handleMenuToggled = () => {
  emit('menuToggled');
};

const { themePreference, setThemePreference, initializeTheme } = useTheme();
const { reduceMotion, toggleReduceMotion, replayIntro } = useMotion();
initializeTheme();

const themeOptions: {
  value: ThemePreference;
  labelKey: string;
  collection: string;
  icon: string;
}[] = [
  { value: 'light', labelKey: 'web.COMMON.theme_light', collection: 'ph', icon: 'sun' },
  { value: 'dark', labelKey: 'web.COMMON.theme_dark', collection: 'ph', icon: 'moon' },
  {
    value: 'auto',
    labelKey: 'web.COMMON.theme_auto',
    collection: 'heroicons',
    icon: 'computer-desktop-solid',
  },
];

const handleThemeSelect = (mode: ThemePreference, event: MouseEvent) => {
  setThemePreference(mode, elementCenter(event.currentTarget as HTMLElement));
};
</script>

<template>
  <div class="mx-auto max-w-3xl space-y-6 p-2 sm:p-4">
    <section
      role="theme"
      aria-labelledby="appearance-heading"
      class="space-y-4">
      <h3
        id="appearance-heading"
        class="font-brand text-base font-semibold"
        style="color: var(--ink)">
        {{ t('web.COMMON.appearance') }}
      </h3>

      <div
        class="space-y-3 rounded-[18px] p-4"
        style="background: var(--soft); border: 1px solid var(--line)">
        <!-- Theme Preference Row: Claro / Oscuro / El del PC -->
        <div class="flex flex-wrap items-center justify-between gap-3">
          <div class="flex min-w-0 items-center gap-2.5">
            <OIcon
              collection="carbon"
              name="light-filled"
              class="size-5 shrink-0"
              style="color: var(--acento)"
              aria-hidden="true" />
            <span class="truncate text-sm font-medium" style="color: var(--ink)">
              {{ t('web.COMMON.theme') }}
            </span>
          </div>
          <div
            role="radiogroup"
            :aria-label="t('web.COMMON.theme')"
            data-testid="theme-preference"
            class="inline-flex flex-wrap gap-1 rounded-full p-1"
            style="background: var(--card); border: 1px solid var(--line)">
            <button
              v-for="option in themeOptions"
              :key="option.value"
              type="button"
              role="radio"
              :aria-checked="themePreference === option.value"
              :data-testid="`theme-option-${option.value}`"
              class="inline-flex h-9 items-center gap-1.5 rounded-full px-3.5 text-xs font-medium transition-all"
              :style="
                themePreference === option.value
                  ? { background: 'var(--solid)', color: 'var(--on-solid)' }
                  : { color: 'var(--muted)' }
              "
              @click="handleThemeSelect(option.value, $event)">
              <OIcon
                :collection="option.collection"
                :name="option.icon"
                class="size-4"
                aria-hidden="true" />
              {{ t(option.labelKey) }}
            </button>
          </div>
        </div>

        <div class="h-px" style="background: var(--line)" aria-hidden="true"></div>

        <!-- Reduce Motion Switch -->
        <div class="flex items-center justify-between gap-4 py-1">
          <div class="min-w-0">
            <p class="text-sm font-medium" style="color: var(--ink)">
              {{ t('web.v14.reduce_motion') }}
            </p>
            <p class="text-xs" style="color: var(--muted)">
              {{ t('web.v14.reduce_motion_desc') }}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            :aria-checked="reduceMotion"
            data-testid="settings-reduce-motion"
            :class="['v14-toggle', reduceMotion ? 'on' : '']"
            @click="toggleReduceMotion">
            <i />
          </button>
        </div>

        <div class="h-px" style="background: var(--line)" aria-hidden="true"></div>

        <!-- Replay Intro Animation -->
        <div class="flex flex-wrap items-center justify-between gap-3 py-1">
          <div class="min-w-0">
            <p class="text-sm font-medium" style="color: var(--ink)">
              {{ t('web.v14.replay_intro') }}
            </p>
            <p class="text-xs" style="color: var(--muted)">
              {{ t('web.v14.replay_intro_desc') }}
            </p>
          </div>
          <button
            type="button"
            data-testid="settings-replay-intro"
            class="v14-btn v14-btn--sm"
            @click="replayIntro">
            <V14Icon name="replay" :size="14" />
            <span>{{ t('web.v14.replay_intro_short') }}</span>
          </button>
        </div>
      </div>
    </section>

    <div
      class="h-px"
      style="background: var(--line)"
      aria-hidden="true"></div>

    <section
      v-if="i18n_enabled"
      role="language"
      aria-labelledby="language-heading"
      class="space-y-4">
      <h3
        id="language-heading"
        class="font-brand text-base font-semibold"
        style="color: var(--ink)">
        {{ t('web.COMMON.language') }}
      </h3>
      <div
        class="rounded-[18px] p-4"
        style="background: var(--soft); border: 1px solid var(--line)">
        <LanguageToggle
          @menu-toggled="handleMenuToggled"
          class="w-full"
          :disabled="isLoading"
          :aria-busy="isLoading" />
        <div class="mt-4 max-w-none space-y-3">
          <p class="text-sm leading-relaxed" style="color: var(--muted)">
            {{ t('web.translations.as_we_add_new_features_our_translations_graduall') }}
          </p>

          <p class="text-sm leading-relaxed" style="color: var(--muted)">
            {{ t('web.translations.were_grateful_to_the') }}
            <router-link
              to="/translations"
              @click="$emit('close')"
              class="font-medium underline"
              style="color: var(--acento)">
              {{ t('web.translations.25_contributors') }}
            </router-link>
            {{ t('web.translations.whove_helped_with_translations_as_we_continue_to') }}
          </p>

          <p class="text-sm leading-relaxed" style="color: var(--muted)">
            {{ t('web.translations.if_youre_interested_in_translation') }}
            <a
              href="https://www.godatalize.com"
              target="_blank"
              rel="noopener noreferrer"
              class="font-medium underline"
              style="color: var(--acento)">
              {{ t('web.translations.our_github_project') }}
            </a>
            {{ t('web.translations.welcomes_contributors_for_both_existing_and_new_') }}
          </p>
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
/* Add any component-specific styles here */
</style>
