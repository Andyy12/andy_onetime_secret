<!-- src/shared/components/v14/V14Shell.vue -->
<script setup lang="ts">
  import V14CommandPalette from '@/shared/components/v14/V14CommandPalette.vue';
  import V14Icon from '@/shared/components/v14/V14Icon.vue';
  import V14SideRail from '@/shared/components/v14/V14SideRail.vue';
  import { useCommandPalette } from '@/shared/composables/useCommandPalette';
  import { useMotion } from '@/shared/composables/useMotion';
  import { buildV14Modules } from '@/shared/config/v14-navigation';
  import { useDomainsStore, useReceiptListStore } from '@/shared/stores';
  import { useAuthStore } from '@/shared/stores/authStore';
  import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
  import { useProductIdentity } from '@/shared/stores/identityStore';
  import { useOrganizationStore } from '@/shared/stores/organizationStore';
  import { isOrganizationSwitcherEnabled } from '@/utils/features';
  import { storeToRefs } from 'pinia';
  import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue';
  import { useI18n } from 'vue-i18n';
  import { useRoute } from 'vue-router';

  const props = withDefaults(
    defineProps<{
      showRail?: boolean;
      showContextBar?: boolean;
      publicWidth?: boolean;
    }>(),
    {
      showRail: true,
      showContextBar: false,
      publicWidth: false,
    }
  );

  const { t } = useI18n();
  const route = useRoute();
  const { bindGlobalShortcut } = useCommandPalette();
  const { booting, introKey, initializeMotion } = useMotion();

  const authStore = useAuthStore();
  const bootstrapStore = useBootstrapStore();
  const identityStore = useProductIdentity();
  const organizationStore = useOrganizationStore();
  const receiptListStore = useReceiptListStore();
  const domainsStore = useDomainsStore();

  const {
    authenticated,
    awaiting_mfa,
    domains_enabled,
    billing_enabled,
    features,
    cust,
  } = storeToRefs(bootstrapStore);
  const { isCustom } = storeToRefs(identityStore);

  const isAuth = computed(() => !!authenticated.value || authStore.isUserPresent);

  const modules = computed(() =>
    buildV14Modules({
      authenticated: isAuth.value,
      awaitingMfa: !!awaiting_mfa.value,
      domainsEnabled: !!domains_enabled.value,
      incomingEnabled: !!features.value?.incoming,
      orgsEnabled: isOrganizationSwitcherEnabled() || organizationStore.hasOrganizations,
      billingEnabled: !!billing_enabled.value,
      isOwner: organizationStore.currentOrganization?.current_user_role === 'owner',
      isColonel: cust.value?.role === 'colonel',
      isCustomDomain: !!isCustom.value,
      receiptsCount: receiptListStore.count,
      domainsCount: domainsStore.count,
    })
  );

  const isSubpage = computed(
    () => route.path !== '/dashboard' && route.path !== '/'
  );

  const currentModuleLabel = computed(() => {
    const matched = modules.value.find((m) => m.match(route.path));
    if (matched) return t(matched.labelKey);
    if (typeof route.meta?.title === 'string') return t(route.meta.title);
    return '';
  });

  const settled = ref(false);
  let settleTimer: ReturnType<typeof setTimeout> | null = null;

  const scheduleSettle = () => {
    settled.value = false;
    if (settleTimer) clearTimeout(settleTimer);
    settleTimer = setTimeout(() => {
      settled.value = true;
    }, booting.value ? 2600 : 1200);
  };

  onMounted(() => {
    initializeMotion();
    bindGlobalShortcut();
    scheduleSettle();
  });

  watch(() => [route.path, introKey.value], scheduleSettle);

  onBeforeUnmount(() => {
    if (settleTimer) clearTimeout(settleTimer);
  });
</script>

<template>
  <div
    :key="introKey"
    :class="[
      'v14-shell',
      publicWidth ? 'v14-shell--public' : '',
      booting ? 'v14-booting' : '',
    ]"
    data-testid="v14-shell">
    <!-- Top Pill Bar Slot -->
    <slot name="topbar" :modules="modules" />

    <!-- Context Bar (shown on subpages so Overview goes straight into V14PageHead) -->
    <div
      v-if="showContextBar && isSubpage"
      class="v14-context-bar"
      data-testid="v14-context-bar">
      <nav class="v14-crumbs" aria-label="Breadcrumb">
        <router-link :to="isAuth ? '/dashboard' : '/'">
          {{ isAuth ? t('web.v14.nav_overview') : t('web.COMMON.title_home') }}
        </router-link>
        <template v-if="currentModuleLabel">
          <V14Icon name="chevDown" :size="13" class="-rotate-90" />
          <strong>{{ currentModuleLabel }}</strong>
        </template>
      </nav>
      <div class="flex flex-wrap items-center gap-2">
        <slot name="context-controls" />
      </div>
    </div>

    <!-- Main Grid Frame: Side Icon Rail + Page Content -->
    <div :class="['v14-frame', !showRail ? 'v14-frame--no-rail' : '']">
      <V14SideRail
        v-if="showRail"
        :modules="modules"
        :authenticated="isAuth"
        :is-custom-domain="!!isCustom" />

      <div
        :class="['v14-main', settled ? 'v14-settled' : '']"
        :style="{ '--base': booting ? '420ms' : '0ms' }">
        <slot :modules="modules" />
        <slot name="footer" />
      </div>
    </div>

    <!-- Global Command Palette (Ctrl+K) -->
    <V14CommandPalette />
  </div>
</template>
