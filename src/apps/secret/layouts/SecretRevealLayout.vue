<!-- src/apps/secret/layouts/SecretRevealLayout.vue -->

<!--
  Secret Reveal Layout for the /secret/:secretIdentifier reveal page.
  Minimal chrome for focused secret viewing experience.
  Composes BaseLayout with BrandedHeader + BrandedFooter.
-->

<script setup lang="ts">
  import BrandedFooter from '@/apps/secret/components/layout/BrandedFooter.vue';
  import BrandedHeader from '@/apps/secret/components/layout/BrandedHeader.vue';
  import V14Shell from '@/shared/components/v14/V14Shell.vue';
  import BaseLayout from '@/shared/layouts/BaseLayout.vue';
  import type { LayoutProps } from '@/types/ui/layouts';
  import { computed } from 'vue';

  const props = withDefaults(defineProps<LayoutProps>(), {
    displayMasthead: false,
    displayNavigation: false,
    displayFeedback: false,
    displayFooterLinks: false,
    displayVersion: false,
    displayToggles: true,
    displayPoweredBy: false,
    // Reveal is a recipient surface: excluded from all but 'all'-scoped banners.
    bannerAudience: 'recipient',
  });

  const mainClasses = computed(() => {
    const base = 'container mx-auto flex min-w-[320px] max-w-2xl flex-1 flex-col px-4 justify-start';
    return props.displayMasthead ? `${base} py-6` : `${base} pt-8 pb-8`;
  });
</script>

<template>
  <BaseLayout v-bind="props">
    <template #main>
      <V14Shell :show-rail="false" :show-context-bar="false" :public-width="true">
        <template #topbar>
          <BrandedHeader v-bind="props" />
        </template>

        <template #default>
          <main :class="mainClasses">
            <slot></slot>
          </main>
        </template>

        <template #footer>
          <BrandedFooter v-bind="props" />
        </template>
      </V14Shell>
    </template>
  </BaseLayout>
</template>
