<!-- src/shared/components/v14/V14TopNavPill.vue -->
<script setup lang="ts">
  import {
    readIndicatorSnapshot,
    writeIndicatorSnapshot,
    type V14ModuleItem,
  } from '@/shared/config/v14-navigation';
  import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
  import { useI18n } from 'vue-i18n';
  import { useRoute } from 'vue-router';

  const props = defineProps<{
    modules: V14ModuleItem[];
  }>();

  const { t } = useI18n();
  const route = useRoute();

  const topbarItems = computed(() =>
    props.modules.filter((m) => m.surfaces.includes('topbar'))
  );

  const activeId = computed(
    () => topbarItems.value.find((m) => m.match(route.path))?.id ?? null
  );

  const navRef = ref<HTMLElement | null>(null);
  const indRef = ref<HTMLElement | null>(null);
  let ro: ResizeObserver | null = null;

  const placeIndicator = () => {
    const nav = navRef.value;
    const ind = indRef.value;
    if (!nav || !ind) return;
    const btn = activeId.value
      ? nav.querySelector<HTMLElement>(`[data-top-tab="${activeId.value}"]`)
      : null;
    if (!btn) {
      ind.style.opacity = '0';
      return;
    }
    const w = btn.offsetWidth;
    const x = btn.offsetLeft;
    ind.style.opacity = '1';
    ind.style.width = `${w}px`;
    ind.style.transform = `translateX(${x}px)`;
    writeIndicatorSnapshot('top-nav', { x, y: 0, w, h: btn.offsetHeight });

    if (nav.scrollWidth > nav.clientWidth && typeof nav.scrollTo === 'function') {
      nav.scrollTo({ left: Math.max(0, x - 24), behavior: 'smooth' });
    }
  };

  onMounted(async () => {
    if (indRef.value) {
      const prev = readIndicatorSnapshot('top-nav');
      if (prev) {
        indRef.value.style.transition = 'none';
        indRef.value.style.width = `${prev.w}px`;
        indRef.value.style.transform = `translateX(${prev.x}px)`;
        void indRef.value.offsetWidth;
        indRef.value.style.transition = '';
      }
    }
    await nextTick();
    placeIndicator();
    if (typeof ResizeObserver !== 'undefined' && navRef.value) {
      ro = new ResizeObserver(placeIndicator);
      ro.observe(navRef.value);
    }
  });

  watch(
    () => [activeId.value, topbarItems.value.length],
    async () => {
      await nextTick();
      placeIndicator();
    }
  );

  onBeforeUnmount(() => ro?.disconnect());
</script>

<template>
  <nav
    v-if="topbarItems.length > 0"
    ref="navRef"
    class="v14-pill v14-nav"
    :aria-label="t('web.layout.dashboard_navigation')"
    data-testid="v14-top-nav">
    <span ref="indRef" class="v14-nav-ind" aria-hidden="true" />
    <router-link
      v-for="(item, idx) in topbarItems"
      :key="item.id"
      :to="item.to"
      :data-top-tab="item.id"
      :data-testid="`top-nav-${item.id}`"
      :aria-current="activeId === item.id ? 'page' : undefined"
      :class="['v14-nav-item', activeId === item.id ? 'on' : '']"
      :style="{ '--i': idx }">
      <span>{{ t(item.labelKey) }}</span>
      <span v-if="item.badge" class="v14-nav-badge">{{ item.badge > 99 ? '99+' : item.badge }}</span>
    </router-link>
  </nav>
</template>
