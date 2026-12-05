<!-- src/shared/layouts/TransactionalLayout.vue -->

<script setup lang="ts">
  import TransactionalFooter from '@/shared/components/layout/TransactionalFooter.vue';
  import TransactionalHeader from '@/shared/components/layout/TransactionalHeader.vue';
  import V14Shell from '@/shared/components/v14/V14Shell.vue';
  import { useProductIdentity } from '@/shared/stores/identityStore';
  import type { LayoutProps } from '@/types/ui/layouts';
  import { storeToRefs } from 'pinia';
  import { computed } from 'vue';

  import BaseLayout from './BaseLayout.vue';

  // Defaults for every boolean prop this layout consumes. Vue coerces a
  // missing Boolean prop to `false`; once `false` is bound, the child
  // component's own withDefaults can't recover it. So each `display*` flag
  // must have its true-default declared here, not relied on downstream.
  const props = withDefaults(defineProps<LayoutProps>(), {
    displayHeader: true,
    displayFeedback: true,
    displayFooterLinks: true,
    displayMasthead: true,
    displayNavigation: true,
    displayVersion: true,
    displayToggles: true,
    displayPoweredBy: true,
  });

  const { isCustom } = storeToRefs(useProductIdentity());

  // Content always starts at top - no vertical centering
  // Custom domains (no MastHead) get extra top padding to compensate
  const mainClasses = computed(() => {
    const base = 'container mx-auto flex min-w-[320px] max-w-full flex-1 flex-col px-0 justify-start';
    return props.displayMasthead ? `${base} py-6` : `${base} pt-8 pb-6`;
  });
</script>

<template>
  <BaseLayout v-bind="props">
    <template #main>
      <V14Shell :show-rail="!isCustom" :show-context-bar="false" :public-width="true">
        <template #topbar="{ modules }">
          <TransactionalHeader v-bind="props" :v14-modules="modules" />
        </template>

        <template #default>
          <main :class="mainClasses" name="DefaultLayout">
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
