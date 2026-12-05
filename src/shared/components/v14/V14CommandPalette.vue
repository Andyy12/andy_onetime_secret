<!-- src/shared/components/v14/V14CommandPalette.vue -->
<script setup lang="ts">
  import V14Icon from '@/shared/components/v14/V14Icon.vue';
  import { useCommandPalette } from '@/shared/composables/useCommandPalette';
  import { useMotion } from '@/shared/composables/useMotion';
  import { useTheme } from '@/shared/composables/useTheme';
  import {
    buildV14Modules,
    type V14NavIcon,
  } from '@/shared/config/v14-navigation';
  import { useDomainsStore, useReceiptListStore } from '@/shared/stores';
  import { useAuthStore } from '@/shared/stores/authStore';
  import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
  import { useProductIdentity } from '@/shared/stores/identityStore';
  import { useLocalReceiptStore } from '@/shared/stores/localReceiptStore';
  import { useOrganizationStore } from '@/shared/stores/organizationStore';
  import { isOrganizationSwitcherEnabled } from '@/utils/features';
  import { storeToRefs } from 'pinia';
  import { computed, nextTick, ref, watch } from 'vue';
  import { useI18n } from 'vue-i18n';
  import { useRouter } from 'vue-router';

  interface PaletteEntry {
    key: string;
    group: string;
    icon: V14NavIcon;
    title: string;
    meta: string;
    run: () => void;
  }

  const { t } = useI18n();
  const router = useRouter();
  const { isPaletteOpen, closePalette } = useCommandPalette();
  const { setThemePreference } = useTheme();
  const { reduceMotion, toggleReduceMotion, replayIntro } = useMotion();

  const authStore = useAuthStore();
  const bootstrapStore = useBootstrapStore();
  const identityStore = useProductIdentity();
  const organizationStore = useOrganizationStore();
  const receiptListStore = useReceiptListStore();
  const domainsStore = useDomainsStore();
  const localReceiptStore = useLocalReceiptStore();

  const {
    authenticated,
    awaiting_mfa,
    domains_enabled,
    billing_enabled,
    features,
    cust,
  } = storeToRefs(bootstrapStore);
  const { isCustom } = storeToRefs(identityStore);

  const query = ref('');
  const cursor = ref(0);
  const inputRef = ref<HTMLInputElement | null>(null);

  const modules = computed(() =>
    buildV14Modules({
      authenticated: !!authenticated.value || authStore.isUserPresent,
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

  const allEntries = computed<PaletteEntry[]>(() => {
    const actionsGroup = t('web.v14.palette_actions');
    const modulesGroup = t('web.v14.palette_modules');
    const settingsGroup = t('web.v14.palette_settings');
    const recentGroup = t('web.v14.palette_recent');

    const quickActions: PaletteEntry[] = [
      {
        key: 'act-new-secret',
        group: actionsGroup,
        icon: 'plus',
        title: t('web.COMMON.button_create_secret'),
        meta: t('web.v14.quick_action'),
        run: () => router.push(authenticated.value ? '/dashboard' : '/'),
      },
      {
        key: 'act-theme-light',
        group: actionsGroup,
        icon: 'sun',
        title: `${t('web.COMMON.theme')}: ${t('web.COMMON.theme_light')}`,
        meta: t('web.v14.quick_action'),
        run: () => setThemePreference('light', { x: window.innerWidth / 2, y: 120 }),
      },
      {
        key: 'act-theme-dark',
        group: actionsGroup,
        icon: 'moon',
        title: `${t('web.COMMON.theme')}: ${t('web.COMMON.theme_dark')}`,
        meta: t('web.v14.quick_action'),
        run: () => setThemePreference('dark', { x: window.innerWidth / 2, y: 120 }),
      },
      {
        key: 'act-theme-auto',
        group: actionsGroup,
        icon: 'monitor',
        title: `${t('web.COMMON.theme')}: ${t('web.COMMON.theme_auto')}`,
        meta: t('web.v14.quick_action'),
        run: () => setThemePreference('auto', { x: window.innerWidth / 2, y: 120 }),
      },
      {
        key: 'act-motion',
        group: actionsGroup,
        icon: 'sparkle',
        title: t('web.v14.reduce_motion'),
        meta: reduceMotion.value ? t('web.COMMON.enabled') : t('web.COMMON.disabled'),
        run: () => toggleReduceMotion(),
      },
      {
        key: 'act-replay',
        group: actionsGroup,
        icon: 'replay',
        title: t('web.v14.replay_intro'),
        meta: t('web.v14.quick_action'),
        run: () => replayIntro(),
      },
    ];

    const moduleItems: PaletteEntry[] = modules.value.map((m) => ({
      key: `mod-${m.id}`,
      group: modulesGroup,
      icon: m.icon,
      title: t(m.labelKey),
      meta: m.to,
      run: () => router.push(m.to),
    }));

    const settingItems: PaletteEntry[] = authenticated.value
      ? [
          {
            key: 'set-security',
            group: settingsGroup,
            icon: 'shield',
            title: t('web.v14.nav_security'),
            meta: '/account/settings/security',
            run: () => router.push('/account/settings/security'),
          },
          {
            key: 'set-api',
            group: settingsGroup,
            icon: 'key',
            title: 'API',
            meta: '/account/settings/api',
            run: () => router.push('/account/settings/api'),
          },
          {
            key: 'set-help',
            group: settingsGroup,
            icon: 'help',
            title: t('web.TITLES.help'),
            meta: '/help',
            run: () => router.push('/help'),
          },
        ]
      : [];

    const recentReceipts: PaletteEntry[] = (localReceiptStore.recentReceipts ?? [])
      .slice(0, 5)
      .map((rec) => ({
        key: `rec-${rec.id}`,
        group: recentGroup,
        icon: 'lock',
        title: rec.memo || rec.receiptShortid || rec.secretShortid,
        meta: `/receipt/${rec.receiptExtid}`,
        run: () => router.push(`/receipt/${rec.receiptExtid}`),
      }));

    return [...quickActions, ...moduleItems, ...settingItems, ...recentReceipts];
  });

  const filteredEntries = computed(() => {
    const term = query.value.trim().toLowerCase();
    if (!term) return allEntries.value;
    return allEntries.value.filter(
      (item) =>
        item.title.toLowerCase().includes(term) ||
        item.meta.toLowerCase().includes(term) ||
        item.group.toLowerCase().includes(term)
    );
  });

  const groupedResults = computed(() => {
    const groups: { name: string; items: { entry: PaletteEntry; index: number }[] }[] = [];
    filteredEntries.value.forEach((entry, index) => {
      let bucket = groups.find((g) => g.name === entry.group);
      if (!bucket) {
        bucket = { name: entry.group, items: [] };
        groups.push(bucket);
      }
      bucket.items.push({ entry, index });
    });
    return groups;
  });

  const activeIndex = computed(() =>
    Math.min(cursor.value, Math.max(0, filteredEntries.value.length - 1))
  );

  const pick = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    closePalette();
    entry.run();
  };

  const onKeydown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      cursor.value = Math.min(filteredEntries.value.length - 1, cursor.value + 1);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      cursor.value = Math.max(0, cursor.value - 1);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      pick(filteredEntries.value[activeIndex.value]);
    } else if (e.key === 'Escape') {
      e.preventDefault();
      closePalette();
    }
  };

  watch(isPaletteOpen, async (open) => {
    if (open) {
      query.value = '';
      cursor.value = 0;
      await nextTick();
      inputRef.value?.focus();
    }
  });
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isPaletteOpen"
      class="v14-veil"
      data-testid="v14-command-palette-veil"
      @pointerdown.self="closePalette">
      <div
        class="v14-palette"
        role="dialog"
        aria-modal="true"
        :aria-label="t('web.v14.search_shortcut')"
        data-testid="v14-command-palette">
        <label class="v14-palette-input">
          <V14Icon name="search" :size="20" />
          <input
            ref="inputRef"
            v-model="query"
            type="text"
            :placeholder="t('web.v14.search_placeholder')"
            @input="cursor = 0"
            @keydown="onKeydown" />
          <kbd class="v14-kbd">esc</kbd>
        </label>

        <div class="v14-palette-list">
          <p
            v-if="filteredEntries.length === 0"
            class="py-8 text-center text-sm"
            style="color: var(--muted)">
            {{ t('web.v14.palette_no_results', { query }) }}
          </p>

          <template v-for="group in groupedResults" :key="group.name">
            <div class="v14-palette-group-title">{{ group.name }}</div>
            <button
              v-for="row in group.items"
              :key="row.entry.key"
              type="button"
              :class="['v14-palette-row', row.index === activeIndex ? 'on' : '']"
              @mouseenter="cursor = row.index"
              @click="pick(row.entry)">
              <span class="v14-palette-ic">
                <V14Icon :name="row.entry.icon" :size="18" />
              </span>
              <span class="v14-palette-txt">
                <strong>{{ row.entry.title }}</strong>
                <small>{{ row.entry.meta }}</small>
              </span>
              <V14Icon name="arrowRight" :size="16" class="v14-palette-go" />
            </button>
          </template>
        </div>

        <footer class="v14-palette-foot">
          <span>
            <kbd class="v14-kbd">↑</kbd>
            <kbd class="v14-kbd">↓</kbd>
            {{ t('web.v14.palette_move') }}
          </span>
          <span>
            <kbd class="v14-kbd">↵</kbd>
            {{ t('web.v14.palette_open') }}
          </span>
          <span>
            <kbd class="v14-kbd">Ctrl</kbd>
            <kbd class="v14-kbd">K</kbd>
            {{ t('web.v14.palette_anywhere') }}
          </span>
        </footer>
      </div>
    </div>
  </Teleport>
</template>
