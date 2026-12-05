<!-- src/apps/secret/layouts/SecretLayout.vue -->

<script setup lang="ts">
  import BrandedHeader from '@/apps/secret/components/layout/BrandedHeader.vue';
  import WorkspaceFooter from '@/apps/workspace/components/layout/WorkspaceFooter.vue';
  import OrganizationContextBar from '@/apps/workspace/components/navigation/OrganizationContextBar.vue';
  import ManagementHeader from '@/shared/components/layout/ManagementHeader.vue';
  import TransactionalFooter from '@/shared/components/layout/TransactionalFooter.vue';
  import TransactionalHeader from '@/shared/components/layout/TransactionalHeader.vue';
  import V14Shell from '@/shared/components/v14/V14Shell.vue';
  import { useOrgPermissions } from '@/shared/composables/useOrgPermissions';
  import BaseLayout from '@/shared/layouts/BaseLayout.vue';
  import { useDomainsStore, useReceiptListStore } from '@/shared/stores';
  import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
  import { useProductIdentity } from '@/shared/stores/identityStore';
  import type { LayoutProps } from '@/types/ui/layouts';
  import { storeToRefs } from 'pinia';
  import { computed, onMounted } from 'vue';

  const props = withDefaults(defineProps<LayoutProps>(), {
    displayMasthead: true,
    displayNavigation: true,
    displayFeedback: true,
    displayFooterLinks: true,
    displayVersion: true,
    displayToggles: true,
    displayPoweredBy: false,
  });

  const bootstrapStore = useBootstrapStore();
  const { authenticated, domains_enabled: domainsEnabled } = storeToRefs(bootstrapStore);
  const { isCustom } = storeToRefs(useProductIdentity());

  const receiptListStore = useReceiptListStore();
  const domainsStore = useDomainsStore();
  const { canManageDomain } = useOrgPermissions();

  onMounted(() => {
    if (authenticated.value) {
      receiptListStore.refreshRecords(true);
      if (domainsEnabled.value && canManageDomain.value) {
        domainsStore.refreshRecords({ force: true });
      }
    }
  });

  const transactionalClasses = computed(() => {
    const base = 'mx-auto flex w-full min-w-[320px] max-w-3xl flex-1 flex-col px-1 sm:px-3 justify-start';
    return props.displayMasthead ? `${base} py-2` : `${base} pt-6 pb-6`;
  });
</script>

<template>
  <BaseLayout v-bind="props">
    <template #main>
      <!-- Authenticated: Full Dashboard v14 shell with side rail + context bar -->
      <V14Shell v-if="authenticated" :show-rail="true" :show-context-bar="true">
        <template #topbar="{ modules }">
          <ManagementHeader v-bind="props" :display-primary-nav="false" :v14-modules="modules" />
        </template>

        <template #context-controls>
          <OrganizationContextBar />
        </template>

        <template #default>
          <main class="mx-auto w-full min-w-[320px] flex-1">
            <slot></slot>
          </main>
        </template>

        <template #footer>
          <WorkspaceFooter v-bind="props" />
        </template>
      </V14Shell>

      <!-- Guest / Public: Dashboard v14 rounded shell (preserving custom-domain BrandedHeader) -->
      <V14Shell v-else :show-rail="!isCustom" :show-context-bar="false" :public-width="true">
        <template #topbar="{ modules }">
          <BrandedHeader v-if="isCustom" v-bind="props" />
          <TransactionalHeader v-else v-bind="props" :v14-modules="modules" />
        </template>

        <template #default>
          <main :class="transactionalClasses">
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
