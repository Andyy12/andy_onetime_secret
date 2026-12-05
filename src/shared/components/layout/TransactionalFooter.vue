<!-- src/shared/components/layout/TransactionalFooter.vue -->

<script setup lang="ts">
  import FooterLinks from '@/shared/components/layout/FooterLinks.vue';
  import FeedbackToggle from '@/shared/components/ui/FeedbackToggle.vue';
  import JurisdictionToggle from '@/shared/components/ui/JurisdictionToggle.vue';
  import LanguageToggle from '@/shared/components/ui/LanguageToggle.vue';
  import ThemeToggle from '@/shared/components/ui/ThemeToggle.vue';
  import { useFooterConfig } from '@/shared/composables/useFooterConfig';
  import {
    GODATALIZE_WEBSITE_LABEL,
    GODATALIZE_WEBSITE_URL,
    NEUTRAL_BRAND_DEFAULTS,
  } from '@/shared/constants/brand';
  import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
  import { useProductIdentity } from '@/shared/stores/identityStore';
  import type { LayoutProps } from '@/types/ui/layouts';
  import { storeToRefs } from 'pinia';
  import { computed } from 'vue';
  import { useI18n } from 'vue-i18n';

  withDefaults(defineProps<LayoutProps>(), {
    displayFeedback: true,
    displayFooterLinks: true,
    displayVersion: true,
    displayToggles: true,
    displayPoweredBy: true,
  });

  const { t } = useI18n();
  const bootstrapStore = useBootstrapStore();
  const {
    regions_enabled,
    regions,
    authentication,
    i18n_enabled,
    ot_version_long,
    ui,
    brand_product_name,
  } = storeToRefs(bootstrapStore);

  const { isCustom } = storeToRefs(useProductIdentity());
  const { showVersionConfig } = useFooterConfig();

  const showRegionsToggle = computed(
    () => regions_enabled.value && !!regions?.value && !isCustom.value
  );
</script>

<template>
  <footer
    class="mt-10 w-full min-w-[320px] border-t pt-6 pb-4 transition-colors"
    style="border-color: var(--line); color: var(--muted)"
    :aria-label="t('web.layout.site_footer')">
    <div class="mx-auto w-full max-w-4xl">
      <FooterLinks v-if="displayFooterLinks" />

      <div
        class="flex flex-col-reverse items-center justify-between gap-4 md:flex-row"
        :class="
          displayFooterLinks && ui?.footer_links?.enabled && (ui?.footer_links?.groups?.length ?? 0) > 0
            ? 'mt-6 border-t pt-6'
            : ''
        "
        style="border-color: var(--line)">
        <div class="flex flex-wrap items-center justify-center text-xs md:justify-start">
          <span
            v-if="displayVersion && showVersionConfig"
            :title="`${t('web.COMMON.version')} v${ot_version_long}`">
            <a
              :href="GODATALIZE_WEBSITE_URL"
              target="_blank"
              rel="noopener noreferrer"
              class="font-medium hover:underline">
              {{ GODATALIZE_WEBSITE_LABEL }}
            </a>
          </span>
          <span
            v-if="displayVersion && showVersionConfig && displayPoweredBy"
            class="px-2">
            •
          </span>
          <span
            v-if="displayPoweredBy"
            :title="`${t('web.homepage.onetime_secret_literal', { product_name: brand_product_name ?? NEUTRAL_BRAND_DEFAULTS.product_name })} ${t('web.COMMON.version')}`">
            <a
              :href="t('web.COMMON.website_url')"
              target="_blank"
              rel="noopener noreferrer">
              {{
                t('web.branding.powered_by_onetime_secret', {
                  product_name: brand_product_name ?? NEUTRAL_BRAND_DEFAULTS.product_name,
                })
              }}
            </a>
          </span>
        </div>

        <div
          v-if="displayToggles"
          class="flex flex-row items-center justify-center gap-3 sm:justify-end">
          <JurisdictionToggle v-if="showRegionsToggle" />
          <ThemeToggle :aria-label="t('web.layout.toggle_dark_mode')" />
          <LanguageToggle v-if="i18n_enabled" :compact="true" max-height="max-h-dvh" />
          <FeedbackToggle v-if="displayFeedback && authentication?.enabled" />
        </div>
      </div>
    </div>
  </footer>
</template>
