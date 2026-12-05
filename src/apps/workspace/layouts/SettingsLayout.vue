<!-- src/apps/workspace/layouts/SettingsLayout.vue -->

<!--
  Settings Layout for workspace account settings pages.
  Provides horizontal tab navigation + content area.
  NOTE: This component does NOT include header/footer - those come from
  the route's meta.layout (WorkspaceLayout) via App.vue.
-->

<script setup lang="ts">
import { getSettingsNavigationSections } from '@/apps/workspace/config/settings-navigation';
import OIcon from '@/shared/components/icons/OIcon.vue';
import V14PageHead from '@/shared/components/v14/V14PageHead.vue';
import {
  readIndicatorSnapshot,
  writeIndicatorSnapshot,
} from '@/shared/config/v14-navigation';
import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
import { debugLog } from '@/utils/debug';
import {
  hasPasswordOf,
  isFullAuthModeOf,
  isOwnerOrAdminOf,
  isSsoEnabledOf,
  isSsoOnlyModeOf,
  isWebAuthnEnabledOf,
} from '@/utils/features';
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { useRoute } from 'vue-router';

const { t } = useI18n();
const route = useRoute();
const bootstrapStore = useBootstrapStore();

const tabItems = computed(() => {
  const features = {
    hasPassword: hasPasswordOf(bootstrapStore),
    isFullAuthMode: isFullAuthModeOf(bootstrapStore),
    isSsoOnlyMode: isSsoOnlyModeOf(bootstrapStore),
    isOwnerOrAdmin: isOwnerOrAdminOf(bootstrapStore),
    isWebAuthnEnabled: isWebAuthnEnabledOf(bootstrapStore),
    isSsoEnabled: isSsoEnabledOf(bootstrapStore),
  };
  const sections = getSettingsNavigationSections(t, features);
  const allItems = sections.flatMap((section) => section.items);
  const visibleItems = allItems.filter((item) => (item.visible ? item.visible() : true));
  debugLog.features('SettingsLayout.tabItems', {
    features,
    allItems: allItems.map(i => i.id),
    visibleItems: visibleItems.map(i => i.id),
  });
  return visibleItems;
});

const isActiveRoute = (item: (typeof tabItems.value)[0]): boolean => {
  if (route.path === item.to || route.path.startsWith(item.to + '/')) return true;
  if (item.children) {
    return item.children.some(
      (child) => route.path === child.to || route.path.startsWith(child.to + '/')
    );
  }
  return false;
};

const activeId = computed(() => tabItems.value.find((i) => isActiveRoute(i))?.id ?? null);

const navRef = ref<HTMLElement | null>(null);
const thumbRef = ref<HTMLElement | null>(null);
let ro: ResizeObserver | null = null;

const placeThumb = () => {
  const nav = navRef.value;
  const thumb = thumbRef.value;
  if (!nav || !thumb) return;
  const activeEl = activeId.value
    ? nav.querySelector<HTMLElement>(`[data-settings-tab="${activeId.value}"]`)
    : null;
  if (!activeEl) {
    thumb.style.opacity = '0';
    return;
  }
  const x = activeEl.offsetLeft;
  const w = activeEl.offsetWidth;
  thumb.style.opacity = '1';
  thumb.style.width = `${w}px`;
  thumb.style.transform = `translateX(${x}px)`;
  writeIndicatorSnapshot('settings-tabs', { x, y: 0, w, h: activeEl.offsetHeight });
};

onMounted(async () => {
  if (thumbRef.value) {
    const prev = readIndicatorSnapshot('settings-tabs');
    if (prev) {
      thumbRef.value.style.transition = 'none';
      thumbRef.value.style.width = `${prev.w}px`;
      thumbRef.value.style.transform = `translateX(${prev.x}px)`;
      void thumbRef.value.offsetWidth;
      thumbRef.value.style.transition = '';
    }
  }
  await nextTick();
  placeThumb();
  if (typeof ResizeObserver !== 'undefined' && navRef.value) {
    ro = new ResizeObserver(placeThumb);
    ro.observe(navRef.value);
  }
});

watch(
  () => [activeId.value, tabItems.value.length],
  async () => {
    await nextTick();
    placeThumb();
  }
);

onBeforeUnmount(() => ro?.disconnect());
</script>

<template>
  <div class="mx-auto w-full max-w-5xl py-2">
    <V14PageHead
      :title="t('web.TITLES.account')"
      :subtitle="t('web.settings.manage_your_account_settings_and_preferences')">
      <template #actions>
        <router-link to="/" class="v14-btn">
          <OIcon
            collection="heroicons"
            name="arrow-left"
            class="size-4"
            aria-hidden="true" />
          {{ t('web.settings.back_to_dashboard') }}
        </router-link>
      </template>
    </V14PageHead>

    <!-- Sliding-Thumb Segmented Tab Navigation (container positioned: relative via .v14-seg) -->
    <nav
      ref="navRef"
      class="v14-seg mb-6"
      aria-label="Settings navigation">
      <span ref="thumbRef" class="v14-seg-thumb" aria-hidden="true" />
      <router-link
        v-for="item in tabItems"
        :key="item.id"
        :to="item.to"
        :data-settings-tab="item.id"
        :class="['v14-seg-btn', isActiveRoute(item) ? 'on' : '']">
        <OIcon
          :collection="item.icon.collection"
          :name="item.icon.name"
          class="size-4"
          aria-hidden="true" />
        {{ item.label }}
      </router-link>
    </nav>

    <!-- Content Area (individual settings pages provide their own .v14-card sections — no nested cards) -->
    <div>
      <slot></slot>
    </div>
  </div>
</template>
