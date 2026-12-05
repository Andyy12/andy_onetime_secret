<!-- src/shared/layouts/ManagementLayout.vue -->

<!--
  Improved Layout with Optional Sidebar

  Key improvements:
  - Constrained main content width (900-1000px) for readability
  - Optional sidebar for metadata and ambient information
  - Better use of screen real estate
  - GitHub-inspired information hierarchy
-->

<script setup lang="ts">
  import WorkspaceFooter from '@/apps/workspace/components/layout/WorkspaceFooter.vue';
  import OrganizationContextBar from '@/apps/workspace/components/navigation/OrganizationContextBar.vue';
  import ManagementHeader from '@/shared/components/layout/ManagementHeader.vue';
  import PreviewModeBanner from '@/shared/components/ui/PreviewModeBanner.vue';
  import V14Shell from '@/shared/components/v14/V14Shell.vue';
  import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
  import { useDomainsStore, useReceiptListStore } from '@/shared/stores';
  import { usePreviewPlanMode } from '@/shared/composables/usePreviewPlanMode';
  import { useOrgPermissions } from '@/shared/composables/useOrgPermissions';
  import { storeToRefs } from 'pinia';
  import type { ImprovedLayoutProps } from '@/types/ui/layouts';
  import { computed, onMounted } from 'vue';

  import BaseLayout from './BaseLayout.vue';

  const props = withDefaults(defineProps<ImprovedLayoutProps>(), {
    displayFeedback: true,
    displayFooterLinks: true,
    displayMasthead: true,
    displayNavigation: true,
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
      <V14Shell data-testid="management-layout" :show-rail="true" :show-context-bar="true">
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
              class="hidden w-72 shrink-0 md:block">
              <slot name="sidebar-left"></slot>
            </aside>

            <main class="min-w-0 flex-1">
              <slot></slot>
            </main>

            <aside
              v-if="showSidebar && sidebarPosition === 'right'"
              class="hidden w-72 shrink-0 md:block">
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
