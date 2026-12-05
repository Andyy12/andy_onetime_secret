<!-- src/apps/workspace/dashboard/DashboardRecent.vue -->

<script setup lang="ts">
  import { useI18n } from 'vue-i18n';
  import TableSkeleton from '@/shared/components/closet/TableSkeleton.vue';
  import EmptyState from '@/shared/components/ui/EmptyState.vue';
  import ErrorDisplay from '@/shared/components/ui/ErrorDisplay.vue';
  import OIcon from '@/shared/components/icons/OIcon.vue';
  import SecretReceiptTable from '@/apps/secret/components/SecretReceiptTable.vue';
  import { InlineToast } from '@/shared/components/ui/notifications';
  import V14Icon from '@/shared/components/v14/V14Icon.vue';
  import V14PageHead from '@/shared/components/v14/V14PageHead.vue';
  import { useReceiptList } from '@/shared/composables/useReceiptList';
  import { onMounted, computed, ref, onBeforeUnmount } from 'vue';

  // Define props
  interface Props {}
  defineProps<Props>();

  const { t } = useI18n(); // auto-import
  const { details, recordCount, isLoading, refreshRecords, error } = useReceiptList();

  const sectionId = ref(`dashboard-recent-${Math.random().toString(36).substring(2, 9)}`);
  const lastRefreshed = ref(new Date());
  const refreshInterval = ref<number | null>(null);

  // Refresh state
  const isRefreshing = ref(false);

  // Toast notification state
  const showToast = ref(false);
  const toastMessage = ref('');

  // Add computed properties for revealed and pending receipts
  const revealedReceipts = computed(() => details.value?.revealed_receipts ?? []);
  const pendingReceipts = computed(() => details.value?.pending_receipts ?? []);

  // Method to force refresh
  const handleRefresh = async () => {
    isRefreshing.value = true;
    await refreshRecords();
    lastRefreshed.value = new Date();
    setTimeout(() => {
      isRefreshing.value = false;
    }, 1500);
  };

  // Set up auto-refresh interval
  onMounted(() => {
    refreshRecords();
    refreshInterval.value = window.setInterval(() => {
      // Auto-refresh status every 5 minutes
      refreshRecords();
      lastRefreshed.value = new Date();
    }, 300000); // Every 5 minutes
  });

  // Clean up
  onBeforeUnmount(() => {
    if (refreshInterval.value) {
      clearInterval(refreshInterval.value);
    }
  });
</script>

<template>
  <div class="mx-auto w-full min-w-[320px] max-w-5xl">
    <V14PageHead :title="t('web.LABELS.title_recent_secrets')">
      <template #actions>
        <span v-if="recordCount > 0" class="v14-pill-tag">
          {{ t('web.LABELS.items_count', { count: recordCount }) }}
        </span>
        <button
          type="button"
          class="v14-btn"
          :aria-label="t('web.LABELS.refresh')"
          @click="handleRefresh">
          <OIcon
            collection="heroicons"
            name="arrow-path"
            :class="['size-4', { 'animate-spin': isRefreshing }]" />
          <span>{{ t('web.LABELS.refresh') }}</span>
        </button>
        <router-link to="/" class="v14-btn v14-btn--accent">
          <V14Icon name="plus" :size="16" />
          <span>{{ t('web.COMMON.button_create_secret') }}</span>
        </router-link>
      </template>
    </V14PageHead>

    <section
      :id="sectionId"
      aria-labelledby="dashboard-recent-heading"
      class="v14-card"
      style="--d: 70ms">
      <h2 id="dashboard-recent-heading" class="sr-only">
        {{ t('web.LABELS.title_recent_secrets') }}
      </h2>

      <ErrorDisplay
        v-if="error"
        :error="error" />

      <div v-else-if="isLoading">
        <TableSkeleton />
      </div>

      <div v-else>
        <div
          role="region"
          aria-live="polite">
          <SecretReceiptTable
            v-if="recordCount > 0"
            :pending-receipts="pendingReceipts"
            :revealed-receipts="revealedReceipts"
            :is-loading="isLoading"
            :aria-labelledby="'dashboard-recent-heading'" />
          <EmptyState
            v-else
            :show-action="true"
            action-route="/"
            :action-text="t('web.secrets.create_a_secret')">
            <template #title>
              {{ t('web.dashboard.title_no_recent_secrets') }}
            </template>
            <template #description>
              <div>{{ t('web.dashboard.get_started_by_creating_your_first_secret') }}</div>
              <div>{{ t('web.secrets.theyll_appear_here_once_youve_shared_them') }}</div>
            </template>
          </EmptyState>
        </div>
      </div>

      <InlineToast
        :show="showToast"
        :message="toastMessage"
        aria-live="polite" />
    </section>
  </div>
</template>
