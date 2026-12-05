<!-- src/apps/workspace/account/settings/ProfileSettings.vue -->

<script setup lang="ts">
  import SettingsLayout from '@/apps/workspace/layouts/SettingsLayout.vue';
  import OIcon from '@/shared/components/icons/OIcon.vue';
  import LanguageToggle from '@/shared/components/ui/LanguageToggle.vue';
  import V14Icon from '@/shared/components/v14/V14Icon.vue';
  import { useAccount } from '@/shared/composables/useAccount';
  import { useMotion } from '@/shared/composables/useMotion';
  import { useTheme, type ThemePreference } from '@/shared/composables/useTheme';
  import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
  import { elementCenter } from '@/shared/utils/themeTransition';
  import { isOwnerOrAdminOf } from '@/utils/features';
  import { formatDisplayDate } from '@/utils/format';
  import { storeToRefs } from 'pinia';
  import { computed, onMounted } from 'vue';
  import { useI18n } from 'vue-i18n';

  const { t } = useI18n();
  const { accountInfo, fetchAccountInfo } = useAccount();
  const { themePreference, setThemePreference, initializeTheme } = useTheme();
  const { reduceMotion, toggleReduceMotion, replayIntro } = useMotion();
  initializeTheme();

  const bootstrapStore = useBootstrapStore();
  const { i18n_enabled, has_password } = storeToRefs(bootstrapStore);
  const canChangeEmail = computed(() => has_password.value && isOwnerOrAdminOf(bootstrapStore));
  const isOwner = computed(() => bootstrapStore.organization?.current_user_role === 'owner');

  const currentEmail = computed(() => bootstrapStore.email);
  const emailVerified = computed(() => accountInfo.value?.email_verified ?? false);

  const accountCreatedDate = computed(() => {
    if (!accountInfo.value?.created_at) return '';
    return formatDisplayDate(new Date(accountInfo.value.created_at));
  });

  const themeOptions: { value: ThemePreference; labelKey: string; icon: 'sun' | 'moon' | 'monitor' }[] = [
    { value: 'light', labelKey: 'web.COMMON.theme_light', icon: 'sun' },
    { value: 'dark', labelKey: 'web.COMMON.theme_dark', icon: 'moon' },
    { value: 'auto', labelKey: 'web.COMMON.theme_auto', icon: 'monitor' },
  ];

  const selectTheme = (mode: ThemePreference, event: MouseEvent) => {
    setThemePreference(mode, elementCenter(event.currentTarget as HTMLElement));
  };

  onMounted(async () => {
    await fetchAccountInfo();
  });
</script>

<template>
  <SettingsLayout>
    <div class="space-y-6">
      <!-- Email Address Card -->
      <section class="v14-card p-0" style="--d: 40ms">
        <div
          class="px-6 py-4"
          style="border-bottom: 1px solid var(--line)">
          <h2 class="flex items-center gap-2.5 font-brand text-base font-semibold" style="color: var(--ink)">
            <OIcon
              collection="heroicons"
              name="envelope"
              class="size-5 shrink-0"
              style="color: var(--acento)"
              aria-hidden="true" />
            {{ t('web.auth.account.email') }}
          </h2>
        </div>

        <div class="px-6 py-5">
          <div class="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p class="font-medium" style="color: var(--ink)">
                {{ currentEmail }}
              </p>
              <div class="mt-1.5 flex items-center gap-1.5">
                <template v-if="!has_password">
                  <span class="v14-pill-tag accent">
                    <OIcon
                      collection="heroicons"
                      name="link-solid"
                      class="size-3.5"
                      aria-hidden="true" />
                    {{ t('web.auth.account.sso_linked') }}
                  </span>
                </template>
                <template v-else>
                  <span :class="['v14-pill-tag', emailVerified ? 'green' : '']">
                    <OIcon
                      v-if="emailVerified"
                      collection="heroicons"
                      name="check-circle-solid"
                      class="size-3.5"
                      aria-hidden="true" />
                    {{ emailVerified ? t('web.auth.account.verified') : t('web.auth.account.not_verified') }}
                  </span>
                </template>
              </div>
            </div>

            <router-link
              v-if="canChangeEmail"
              to="/account/settings/profile/email"
              class="v14-btn v14-btn--sm">
              {{ t('web.settings.profile.change_email') }}
              <OIcon
                collection="heroicons"
                name="arrow-right-solid"
                class="size-3.5"
                aria-hidden="true" />
            </router-link>
          </div>

          <div
            v-if="accountCreatedDate"
            class="mt-4 pt-4"
            style="border-top: 1px solid var(--line)">
            <p class="text-xs font-medium" style="color: var(--muted)">
              {{ t('web.auth.account.created') }}
            </p>
            <p class="mt-0.5 text-sm" style="color: var(--ink-2)">
              {{ accountCreatedDate }}
            </p>
          </div>
        </div>
      </section>

      <!-- Preferences Card -->
      <section class="v14-card p-0" style="--d: 100ms">
        <div
          class="px-6 py-4"
          style="border-bottom: 1px solid var(--line)">
          <h2 class="flex items-center gap-2.5 font-brand text-base font-semibold" style="color: var(--ink)">
            <OIcon
              collection="heroicons"
              name="adjustments-horizontal-solid"
              class="size-5 shrink-0"
              style="color: var(--acento)"
              aria-hidden="true" />
            {{ t('web.settings.preferences') }}
          </h2>
        </div>

        <div>
          <!-- 3-Way Theme Selector (Claro · Oscuro · El del PC) -->
          <div class="px-6 py-5" style="border-bottom: 1px solid var(--line)">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div class="flex items-center gap-3">
                <OIcon
                  collection="carbon"
                  name="light-filled"
                  class="size-5"
                  style="color: var(--muted)"
                  aria-hidden="true" />
                <div>
                  <p class="text-sm font-medium" style="color: var(--ink)">
                    {{ t('web.COMMON.appearance') }}
                  </p>
                  <p class="text-xs" style="color: var(--muted)">
                    {{ t('web.settings.theme.choose_light_or_dark_theme') }}
                  </p>
                </div>
              </div>

              <div
                role="radiogroup"
                :aria-label="t('web.COMMON.theme')"
                data-testid="profile-theme-selector"
                class="inline-flex flex-wrap gap-1 rounded-full p-1"
                style="background: var(--soft); border: 1px solid var(--line)">
                <button
                  v-for="opt in themeOptions"
                  :key="opt.value"
                  type="button"
                  role="radio"
                  :aria-checked="themePreference === opt.value"
                  :data-testid="`profile-theme-${opt.value}`"
                  class="inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-all"
                  :style="
                    themePreference === opt.value
                      ? { background: 'var(--solid)', color: 'var(--on-solid)' }
                      : { color: 'var(--muted)' }
                  "
                  @click="selectTheme(opt.value, $event)">
                  <V14Icon :name="opt.icon" :size="14" />
                  <span>{{ t(opt.labelKey) }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Reduce Motion & Replay Intro -->
          <div class="px-6 py-5" style="border-bottom: 1px solid var(--line)">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div class="flex items-center gap-3">
                <V14Icon name="sparkle" :size="18" style="color: var(--muted)" />
                <div>
                  <p class="text-sm font-medium" style="color: var(--ink)">
                    {{ t('web.v14.reduce_motion') }}
                  </p>
                  <p class="text-xs" style="color: var(--muted)">
                    {{ t('web.v14.reduce_motion_desc') }}
                  </p>
                </div>
              </div>
              <div class="flex items-center gap-3">
                <button
                  type="button"
                  data-testid="profile-replay-intro"
                  class="v14-btn v14-btn--sm"
                  @click="replayIntro">
                  <V14Icon name="replay" :size="14" />
                  <span>{{ t('web.v14.replay_intro_short') }}</span>
                </button>
                <button
                  type="button"
                  role="switch"
                  :aria-checked="reduceMotion"
                  data-testid="profile-reduce-motion"
                  :class="['v14-toggle', reduceMotion ? 'on' : '']"
                  @click="toggleReduceMotion">
                  <i />
                </button>
              </div>
            </div>
          </div>

          <!-- Language Setting -->
          <div
            v-if="i18n_enabled"
            class="px-6 py-5">
            <div class="flex flex-wrap items-center justify-between gap-4">
              <div class="flex items-center gap-3">
                <OIcon
                  collection="heroicons"
                  name="language"
                  class="size-5"
                  style="color: var(--muted)"
                  aria-hidden="true" />
                <div>
                  <p class="text-sm font-medium" style="color: var(--ink)">
                    {{ t('web.COMMON.language') }}
                  </p>
                  <p class="text-xs" style="color: var(--muted)">
                    {{ t('web.settings.language.select_your_preferred_language') }}
                  </p>
                </div>
              </div>
              <LanguageToggle />
            </div>

            <div
              v-if="isOwner"
              class="mt-4 rounded-[16px] p-4"
              style="background: var(--soft); border: 1px solid var(--line)">
              <div class="space-y-2 text-xs leading-relaxed" style="color: var(--muted)">
                <p>{{ t('web.translations.as_we_add_new_features_our_translations_graduall') }}</p>
                <p>
                  {{ t('web.translations.were_grateful_to_the') }}
                  <a
                    href="https://docs.onetimesecret.com/en/translations/"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="font-medium underline"
                    style="color: var(--acento)">
                    {{ t('web.translations.25_contributors') }}
                  </a>
                  {{ t('web.translations.whove_helped_with_translations_as_we_continue_to') }}
                </p>
                <p>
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
          </div>
        </div>
      </section>
    </div>
  </SettingsLayout>
</template>
