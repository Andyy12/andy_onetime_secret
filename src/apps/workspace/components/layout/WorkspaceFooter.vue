<!-- src/apps/workspace/components/layout/WorkspaceFooter.vue -->

<script setup lang="ts">
  import { useFooterConfig } from '@/shared/composables/useFooterConfig';
  import {
    GODATALIZE_WEBSITE_LABEL,
    GODATALIZE_WEBSITE_URL,
    NEUTRAL_BRAND_DEFAULTS,
  } from '@/shared/constants/brand';
  import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
  import type { LayoutProps } from '@/types/ui/layouts';
  import { isExternalUrl } from '@/utils/url';
  import { storeToRefs } from 'pinia';
  import { computed } from 'vue';
  import { useI18n } from 'vue-i18n';

  withDefaults(defineProps<LayoutProps>(), {
    displayFooterLinks: true,
    displayVersion: true,
    displayToggles: false,
    displayPoweredBy: true,
  });

  const { t, locale } = useI18n();
  const bootstrapStore = useBootstrapStore();
  const { ot_version_long, support_host, ui, brand_product_name } = storeToRefs(bootstrapStore);
  const { showVersionConfig } = useFooterConfig();

  interface FooterLink {
    label: string;
    href: string;
  }

  const docsBase = computed(() => {
    const host = support_host.value;
    return host ? `https://${host}` : '';
  });

  const docsLocale = computed(() => {
    const lang = locale.value;
    return lang?.split(/[-_]/)[0] || 'en';
  });

  const defaultLinks: { i18nKey: string; href: () => string }[] = [
    {
      i18nKey: 'web.footer.api_docs',
      href: () => `${docsBase.value}/${docsLocale.value}/rest-api/`,
    },
    {
      i18nKey: 'web.footer.branding_guide',
      href: () => `${docsBase.value}/${docsLocale.value}/custom-domains/brand-guide/`,
    },
    {
      i18nKey: 'web.TITLES.feedback',
      href: () => '/feedback',
    },
  ];

  const workspaceLinksEnabled = computed(() => ui.value?.workspace_links?.enabled ?? true);

  const footerLinks = computed((): FooterLink[] => {
    if (!workspaceLinksEnabled.value) {
      return [];
    }
    const links = ui.value?.workspace_links?.links;
    if (links?.length) {
      return links
        .filter((link) => link.url?.trim())
        .map((link) => ({
          label: link.i18n_key ? t(link.i18n_key) : link.text || '',
          href: link.url!,
        }));
    }
    return defaultLinks.map((def) => ({
      label: t(def.i18nKey),
      href: def.href(),
    }));
  });
</script>

<template>
  <footer
    class="v14-footer mt-12 w-full min-w-[320px]"
    :aria-label="t('web.layout.site_footer')">
    <div
      v-if="displayFooterLinks && ui?.footer_links?.enabled !== false && footerLinks.length > 0"
      class="flex flex-wrap items-center gap-x-5 gap-y-2">
      <a
        v-for="link in footerLinks"
        :key="link.href"
        :href="link.href"
        :target="isExternalUrl(link.href) ? '_blank' : '_self'"
        :rel="isExternalUrl(link.href) ? 'noopener noreferrer' : undefined"
        class="text-xs font-medium transition-colors">
        {{ link.label }}
      </a>
    </div>

    <div class="ml-auto flex flex-wrap items-center gap-x-3 text-xs">
      <span
        v-if="displayVersion && showVersionConfig"
        :title="`${t('web.COMMON.version')} v${ot_version_long}`">
        <a
          :href="GODATALIZE_WEBSITE_URL"
          target="_blank"
          rel="noopener noreferrer"
          class="font-medium">
          {{ GODATALIZE_WEBSITE_LABEL }}
        </a>
      </span>
      <span
        v-if="displayVersion && showVersionConfig && displayPoweredBy"
        aria-hidden="true">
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
  </footer>
</template>
