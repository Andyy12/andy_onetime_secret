<!-- src/apps/workspace/dashboard/DashboardIndex.vue -->

<script setup lang="ts">
  import RecentSecretsTable from '@/apps/secret/components/RecentSecretsTable.vue';
  import PrivacyOptionsBar from '@/apps/workspace/components/forms/PrivacyOptionsBar.vue';
  import WorkspaceSecretForm from '@/apps/workspace/components/forms/WorkspaceSecretForm.vue';
  import OrganizationContextBar from '@/apps/workspace/components/navigation/OrganizationContextBar.vue';
  import UpgradeBanner from '@/apps/workspace/dashboard/components/UpgradeBanner.vue';
  import { loggingService } from '@/services/logging.service';
  import V14CountUp from '@/shared/components/v14/V14CountUp.vue';
  import V14Icon from '@/shared/components/v14/V14Icon.vue';
  import V14PageHead from '@/shared/components/v14/V14PageHead.vue';
  import type { V14NavIcon } from '@/shared/config/v14-navigation';
  import { useDomainsStore, useReceiptListStore } from '@/shared/stores';
  import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
  import { useProductIdentity } from '@/shared/stores/identityStore';
  import { useLocalReceiptStore } from '@/shared/stores/localReceiptStore';
  import { storeToRefs } from 'pinia';
  import { computed, ref } from 'vue';
  import { useI18n } from 'vue-i18n';

  const { t } = useI18n();

  const identityStore = useProductIdentity();
  const { primaryColor } = storeToRefs(identityStore);

  const bootstrapStore = useBootstrapStore();
  const { cust, domains_enabled } = storeToRefs(bootstrapStore);
  const receiptListStore = useReceiptListStore();
  const domainsStore = useDomainsStore();
  const localReceiptStore = useLocalReceiptStore();

  const secretFormRef = ref<InstanceType<typeof WorkspaceSecretForm> | null>(null);
  const recentSecretsTableRef = ref<InstanceType<typeof RecentSecretsTable> | null>(null);

  const currentTtl = computed(() => secretFormRef.value?.currentTtl ?? 604800);
  const currentPassphrase = computed(() => secretFormRef.value?.currentPassphrase ?? '');
  const isSubmitting = computed(() => secretFormRef.value?.isSubmitting ?? false);

  const hotStatId = ref<'active' | 'revealed' | 'total' | 'domains'>('active');

  const activeCount = computed(() => {
    const pending = receiptListStore.details?.pending_receipts?.length;
    if (typeof pending === 'number') return pending;
    return receiptListStore.count ?? localReceiptStore.localReceipts?.length ?? 0;
  });

  const revealedCount = computed(() => {
    const revealed = receiptListStore.details?.revealed_receipts?.length;
    if (typeof revealed === 'number') return revealed;
    return cust.value?.secrets_shared ?? 0;
  });

  const totalCount = computed(() => {
    const created = cust.value?.secrets_created;
    if (typeof created === 'number' && created > 0) return created;
    return activeCount.value + revealedCount.value;
  });

  const domainsCount = computed(() => domainsStore.count ?? 0);

  const statTiles = computed<
    {
      id: 'active' | 'revealed' | 'total' | 'domains';
      label: string;
      value: number;
      foot: string;
      icon: V14NavIcon;
    }[]
  >(() => {
    const tiles: {
      id: 'active' | 'revealed' | 'total' | 'domains';
      label: string;
      value: number;
      foot: string;
      icon: V14NavIcon;
    }[] = [
      {
        id: 'active',
        label: t('web.v14.kpi_active'),
        value: activeCount.value,
        foot: t('web.v14.kpi_active_foot'),
        icon: 'lock',
      },
      {
        id: 'revealed',
        label: t('web.v14.kpi_revealed'),
        value: revealedCount.value,
        foot: t('web.v14.kpi_revealed_foot'),
        icon: 'eye',
      },
      {
        id: 'total',
        label: t('web.v14.kpi_total'),
        value: totalCount.value,
        foot: t('web.v14.kpi_total_foot'),
        icon: 'shield',
      },
    ];

    if (domains_enabled.value) {
      tiles.push({
        id: 'domains',
        label: t('web.v14.kpi_domains'),
        value: domainsCount.value,
        foot: t('web.v14.kpi_domains_foot'),
        icon: 'globe',
      });
    } else {
      tiles.push({
        id: 'domains',
        label: t('web.LABELS.receipts'),
        value: receiptListStore.count ?? 0,
        foot: t('web.v14.kpi_total_foot'),
        icon: 'clock',
      });
    }

    return tiles;
  });

  const handleTtlUpdate = (value: number) => {
    secretFormRef.value?.updateTtl(value);
  };

  const handlePassphraseUpdate = (value: string) => {
    secretFormRef.value?.updatePassphrase(value);
  };

  const handleSecretCreated = () => {
    const timestamp = Date.now();
    loggingService.debug('[DEBUG:DashboardIndex] handleSecretCreated called', {
      timestamp,
      hasTableRef: !!recentSecretsTableRef.value,
    });
    recentSecretsTableRef.value?.fetch();
  };
</script>

<template>
  <div class="w-full min-w-[320px]">
    <!-- Page Header (Word-by-word choreography + Scope Controls) -->
    <V14PageHead
      :title="t('web.TITLES.dashboard')"
      :subtitle="t('web.v14.overview_subtitle')">
      <template #actions>
        <OrganizationContextBar />
      </template>
    </V14PageHead>

    <UpgradeBanner class="mb-5" />

    <!-- Dashboard v14 Interactive KPI Strip (.v14-stat.hot radial brand glow) -->
    <section
      class="v14-stats-grid"
      data-testid="v14-kpi-grid"
      :aria-label="t('web.TITLES.dashboard')">
      <button
        v-for="(tile, idx) in statTiles"
        :key="tile.id"
        type="button"
        :data-testid="`v14-stat-${tile.id}`"
        :aria-pressed="hotStatId === tile.id"
        :class="['v14-stat', hotStatId === tile.id ? 'hot' : '']"
        :style="{ '--s': idx }"
        @click="hotStatId = tile.id">
        <span class="v14-stat-glow" aria-hidden="true" />
        <div class="v14-stat-head">
          <span>{{ tile.label }}</span>
          <span class="v14-stat-ic" aria-hidden="true">
            <V14Icon :name="tile.icon" :size="17" />
          </span>
        </div>
        <div class="v14-stat-val">
          <V14CountUp :value="tile.value" />
        </div>
        <div class="v14-stat-foot">
          <span>{{ tile.foot }}</span>
        </div>
      </button>
    </section>

    <!-- Asymmetric 2-Column Bento: Composer (Left) + Recent Receipts (Right) -->
    <div class="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(0,1.38fr)_minmax(340px,0.88fr)]">
      <div class="min-w-0 space-y-3">
        <PrivacyOptionsBar
          :current-ttl="currentTtl"
          :current-passphrase="currentPassphrase"
          :is-submitting="isSubmitting"
          @update:ttl="handleTtlUpdate"
          @update:passphrase="handlePassphraseUpdate" />

        <WorkspaceSecretForm
          ref="secretFormRef"
          :primary-color="primaryColor"
          @created="handleSecretCreated" />
      </div>

      <div class="v14-card min-w-0" style="--d: 140ms">
        <RecentSecretsTable
          ref="recentSecretsTableRef"
          :show-workspace-mode-toggle="true" />
      </div>
    </div>
  </div>
</template>
