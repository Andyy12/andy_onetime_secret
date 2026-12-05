<!-- src/apps/workspace/layouts/WorkspaceLayout.vue -->

<script setup lang="ts">
  import WorkspaceFooter from '@/apps/workspace/components/layout/WorkspaceFooter.vue';
  import OrganizationContextBar from '@/apps/workspace/components/navigation/OrganizationContextBar.vue';
  import ManagementHeader from '@/shared/components/layout/ManagementHeader.vue';
  import PreviewModeBanner from '@/shared/components/ui/PreviewModeBanner.vue';
  import V14Shell from '@/shared/components/v14/V14Shell.vue';
  import { useOrgPermissions } from '@/shared/composables/useOrgPermissions';
  import { usePreviewPlanMode } from '@/shared/composables/usePreviewPlanMode';
  import BaseLayout from '@/shared/layouts/BaseLayout.vue';
  import { useDomainsStore, useReceiptListStore } from '@/shared/stores';
  import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
  import type { ImprovedLayoutProps } from '@/types/ui/layouts';
  import { storeToRefs } from 'pinia';
  import { computed, onMounted } from 'vue';

  const props = withDefaults(defineProps<ImprovedLayoutProps>(), {
    displayFeedback: true,
    displayFooterLinks: true,
    displayMasthead: true,
    displayNavigation: true,
    displayPrimaryNav: false,
    displayVersion: true,
    displayToggles: true,
    displayPoweredBy: true,
    showSidebar: false,
    sidebarPosition: 'right',
    bannerAudience: 'workspace',
  });

  const receiptListStore = useReceiptListStore();
  const domainsStore = useDomainsStore();
  const bootstrapStore = useBootstrapStore();
  const { domains_enabled } = storeToRefs(bootstrapStore);

  const { isPreviewModeActive } = usePreviewPlanMode();
  const { canManageDomain } = useOrgPermissions();

  onMounted(() => {
    receiptListStore.refreshRecords(true);
    if (domains_enabled.value && canManageDomain.value) {
      domainsStore.refreshRecords({ force: true });
    }
  });

  const layoutProps = computed(() => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { showSidebar, sidebarPosition, ...rest } = props;
    return rest;
  });
</script>

<template>
  <BaseLayout v-bind="layoutProps">
    <template #header>
      <PreviewModeBanner v-if="isPreviewModeActive" />
    </template>

    <template #main>
      <V14Shell :show-rail="true" :show-context-bar="true">
        <template #topbar="{ modules }">
          <ManagementHeader v-bind="layoutProps" :v14-modules="modules" />
        </template>

        <template #context-controls>
          <OrganizationContextBar />
        </template>

        <template #default>
          <div class="flex items-start gap-6">
            <aside
              v-if="showSidebar && sidebarPosition === 'left'"
              class="hidden w-72 shrink-0 lg:block">
              <slot name="sidebar-left"></slot>
            </aside>

            <main class="min-w-0 flex-1">
              <slot></slot>
            </main>

            <aside
              v-if="showSidebar && sidebarPosition === 'right'"
              class="hidden w-72 shrink-0 lg:block">
              <slot name="sidebar-right"></slot>
            </aside>
          </div>
        </template>

        <template #footer>
          <WorkspaceFooter v-bind="layoutProps" />
        </template>
      </V14Shell>
    </template>
  </BaseLayout>
</template>
