<!-- src/apps/session/layouts/AuthLayout.vue -->

<script setup lang="ts">
import TransactionalFooter from '@/shared/components/layout/TransactionalFooter.vue';
import TransactionalHeader from '@/shared/components/layout/TransactionalHeader.vue';
import V14Shell from '@/shared/components/v14/V14Shell.vue';
import BaseLayout from '@/shared/layouts/BaseLayout.vue';
import type { LayoutProps } from '@/types/ui/layouts';
import { computed } from 'vue';

const props = withDefaults(defineProps<LayoutProps>(), {
  displayMasthead: false,
  displayNavigation: false,
  displayFooterLinks: false,
  displayFeedback: false,
  displayVersion: true,
  displayToggles: true,
  displayPoweredBy: true,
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
        <template #topbar="{ modules }">
          <TransactionalHeader v-bind="props" :v14-modules="modules" />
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
