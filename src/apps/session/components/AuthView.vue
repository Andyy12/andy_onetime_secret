<!-- src/apps/session/components/AuthView.vue -->

<script setup lang="ts">
  import { useI18n } from 'vue-i18n';
  import OIcon from '@/shared/components/icons/OIcon.vue';
  import {
    useJurisdictionStore,
    useJurisdictionDisplayNames,
  } from '@/shared/stores/jurisdictionStore';
  import { computed } from 'vue';

  interface IconConfig {
    collection: string;
    name: string;
  }

  interface Props {
    heading: string;
    headingId: string;
    title?: string | null;
    titleLogo?: string | null;
    featureIcon?: IconConfig;
    withHeading?: boolean;
    withSubheading?: boolean;
    hideIcon?: boolean;
    /**
     * Omit the title icon/logo block entirely (v-if), reclaiming its space.
     * Differs from `hideIcon`, which only makes the icon `invisible` to
     * preserve vertical alignment. Used by focused status pages that want the
     * heading at the top with no brand mark competing for attention.
     */
    omitIcon?: boolean;
    hideBackgroundIcon?: boolean;
    showReturnHome?: boolean;
  }

  // Define props with defaults
  const props = withDefaults(defineProps<Props>(), {
    title: null,
    titleLogo: null,
    withHeading: true,
    withSubheading: false,
    hideIcon: false,
    omitIcon: false,
    hideBackgroundIcon: false,
    showReturnHome: true,
    featureIcon: () => ({
      collection: 'material-symbols',
      name: 'shield-locked-outline',
    }),
  });

  const { t } = useI18n();

  // Initialize jurisdiction store
  const jurisdictionStore = useJurisdictionStore();
  const { currentJurisdictionWithDisplayName } = useJurisdictionDisplayNames();

  // Compute the current jurisdiction or default to unknown
  // Uses resolved display_name from i18n
  const currentJurisdiction = computed(() =>
    currentJurisdictionWithDisplayName.value || {
      identifier: t('web.regions.unknown_jurisdiction'),
      display_name_i18n_key: 'web.regions.unknown_jurisdiction',
      display_name: t('web.regions.unknown_jurisdiction'),
      domain: '',
      icon: {
        collection: 'mdi',
        name: 'help-circle',
      },
      enabled: false,
    }
  );

  // Compute the background icon based on jurisdiction status.
  // Uses the resolved icon (jurisdiction.icon ?? identifier mapping ?? globe),
  // not the raw config icon which is undefined when JURISDICTIONS omits it.
  const backgroundIcon = computed((): IconConfig => {
    if (jurisdictionStore.enabled) {
      return currentJurisdiction.value.icon;
    }
    return props.featureIcon;
  });

  // Compute the icon to show based on jurisdiction status
  const iconToShow = computed((): IconConfig => {
    if (jurisdictionStore.enabled) {
      return currentJurisdiction.value.icon;
    }
    return props.featureIcon;
  });
</script>

<template>
  <div class="relative flex w-full flex-1 items-start justify-center px-2 pt-4 pb-8 sm:px-6 sm:pt-8">
    <div class="relative z-10 w-full min-w-[320px] max-w-md space-y-7">
      <!-- Title Icon / Custom Domain Logo -->
      <div
        v-if="!omitIcon"
        class="flex flex-col items-center"
        :class="{ invisible: hideIcon }">
        <RouterLink
          to="/"
          class="group"
          :aria-label="t('web.layout.return_to_home_page')">
          <template v-if="titleLogo">
            <img
              :src="titleLogo"
              :alt="title ?? ''"
              class="h-14 max-w-[200px] object-contain transition-transform duration-300 group-hover:scale-105" />
          </template>
          <template v-else>
            <div
              class="grid size-16 place-items-center rounded-[20px] transition-transform duration-300 group-hover:scale-105"
              style="background: var(--acento-soft); color: var(--acento); border: 1px solid color-mix(in srgb, var(--acento) 22%, var(--line))">
              <OIcon
                v-if="iconToShow && iconToShow.collection && iconToShow.name"
                :collection="iconToShow.collection"
                :name="iconToShow.name"
                size="8"
                class="size-8"
                aria-hidden="true" />
            </div>
          </template>
        </RouterLink>
      </div>

      <!-- Title Text -->
      <div class="space-y-2 text-center">
        <h1
          :id="headingId"
          v-if="withHeading"
          class="font-brand text-2xl font-semibold tracking-tight sm:text-3xl"
          style="color: var(--ink)">
          {{ heading }}
        </h1>
        <p
          v-if="withSubheading && jurisdictionStore.enabled"
          class="flex items-center justify-center text-xs sm:text-sm"
          style="color: var(--muted)">
          <span class="mr-1">
            {{ t('web.regions.serving_you_from_the') }}:
            <span class="font-medium" style="color: var(--ink-2)">{{ currentJurisdiction.display_name }}</span>
          </span>
        </p>
      </div>

      <!-- Form Card in Dashboard v14 .v14-card -->
      <div
        role="region"
        :aria-labelledby="headingId"
        class="v14-card p-6 sm:p-8"
        style="--d: 60ms">
        <slot name="form"></slot>
      </div>

      <!-- Footer -->
      <div class="space-y-5 text-center">
        <div class="text-sm">
          <slot name="footer"></slot>
        </div>

        <div
          v-if="showReturnHome"
          class="pt-5"
          style="border-top: 1px solid var(--line)">
          <RouterLink
            to="/"
            class="v14-btn v14-btn--sm"
            :aria-label="t('web.layout.return_to_home_page')">
            <span>{{ t('web.layout.return_home') }}</span>
          </RouterLink>
        </div>
      </div>
    </div>
  </div>
</template>
