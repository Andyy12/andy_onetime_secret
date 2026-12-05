<!-- src/shared/components/v14/V14SideRail.vue -->
<script setup lang="ts">
  import V14Icon from '@/shared/components/v14/V14Icon.vue';
  import { useAuth } from '@/shared/composables/useAuth';
  import { useTheme, type ThemePreference } from '@/shared/composables/useTheme';
  import {
    readIndicatorSnapshot,
    writeIndicatorSnapshot,
    type V14ModuleItem,
    type V14NavIcon,
  } from '@/shared/config/v14-navigation';
  import { elementCenter } from '@/shared/utils/themeTransition';
  import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
  import { useI18n } from 'vue-i18n';
  import { useRoute } from 'vue-router';

  const props = withDefaults(
    defineProps<{
      modules: V14ModuleItem[];
      authenticated?: boolean;
      isCustomDomain?: boolean;
    }>(),
    {
      authenticated: false,
      isCustomDomain: false,
    }
  );

  const { t } = useI18n();
  const route = useRoute();
  const { logout } = useAuth();
  const { themePreference, setThemePreference, initializeTheme } = useTheme();
  initializeTheme();

  const themeOptions = computed<
    { mode: ThemePreference; icon: V14NavIcon; label: string; icClass: string }[]
  >(() => [
    {
      mode: 'light',
      icon: 'sun',
      label: t('web.COMMON.theme_light'),
      icClass: 'v14-sun-ic',
    },
    {
      mode: 'dark',
      icon: 'moon',
      label: t('web.COMMON.theme_dark'),
      icClass: 'v14-moon-ic',
    },
    {
      mode: 'auto',
      icon: 'monitor',
      label: t('web.COMMON.theme_auto'),
      icClass: 'v14-pc-ic',
    },
  ]);

  const railModules = computed(() =>
    props.modules.filter((m) => m.surfaces.includes('rail') || m.surfaces.includes('mobile'))
  );

  const activeRailId = computed(
    () => railModules.value.find((m) => m.match(route.path))?.id ?? null
  );

  const activeFootId = computed(() => {
    if (route.path.startsWith('/help')) return 'help';
    if (route.path.startsWith('/feedback')) return 'feedback';
    return null;
  });

  const themeGroupRef = ref<HTMLElement | null>(null);
  const themeIndRef = ref<HTMLElement | null>(null);
  const mainGroupRef = ref<HTMLElement | null>(null);
  const mainIndRef = ref<HTMLElement | null>(null);
  const footGroupRef = ref<HTMLElement | null>(null);
  const footIndRef = ref<HTMLElement | null>(null);

  let resizeObserver: ResizeObserver | null = null;

  function placeGroupIndicator(
    group: HTMLElement | null,
    ind: HTMLElement | null,
    selector: string | null,
    storageKey: string
  ) {
    if (!group || !ind) return;
    const btn = selector ? group.querySelector<HTMLElement>(selector) : null;
    if (!btn) {
      ind.style.opacity = '0';
      ind.style.scale = '0.4';
      return;
    }
    const x = btn.offsetLeft;
    const y = btn.offsetTop;
    ind.style.opacity = '1';
    ind.style.scale = '1';
    ind.style.transform = `translate(${x}px, ${y}px)`;
    writeIndicatorSnapshot(storageKey, { x, y, w: btn.offsetWidth, h: btn.offsetHeight });
  }

  function primeFromSnapshot(ind: HTMLElement | null, storageKey: string) {
    if (!ind) return;
    const prev = readIndicatorSnapshot(storageKey);
    if (!prev) return;
    ind.style.transition = 'none';
    ind.style.transform = `translate(${prev.x}px, ${prev.y}px)`;
    void ind.offsetWidth;
    ind.style.transition = '';
  }

  const syncAllIndicators = () => {
    placeGroupIndicator(
      themeGroupRef.value,
      themeIndRef.value,
      `[data-rail-mode="${themePreference.value}"]`,
      'rail-theme'
    );
    placeGroupIndicator(
      mainGroupRef.value,
      mainIndRef.value,
      activeRailId.value ? `[data-rail-id="${activeRailId.value}"]` : null,
      'rail-main'
    );
    placeGroupIndicator(
      footGroupRef.value,
      footIndRef.value,
      activeFootId.value ? `[data-rail-foot="${activeFootId.value}"]` : null,
      'rail-foot'
    );
  };

  const handleThemeClick = (mode: ThemePreference, event: MouseEvent) => {
    const center = elementCenter(event.currentTarget as HTMLElement);
    setThemePreference(mode, center);
  };

  onMounted(async () => {
    primeFromSnapshot(themeIndRef.value, 'rail-theme');
    primeFromSnapshot(mainIndRef.value, 'rail-main');
    primeFromSnapshot(footIndRef.value, 'rail-foot');
    await nextTick();
    syncAllIndicators();

    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(syncAllIndicators);
      if (themeGroupRef.value) resizeObserver.observe(themeGroupRef.value);
      if (mainGroupRef.value) resizeObserver.observe(mainGroupRef.value);
      if (footGroupRef.value) resizeObserver.observe(footGroupRef.value);
    }
  });

  watch(
    () => [themePreference.value, activeRailId.value, activeFootId.value, railModules.value.length],
    async () => {
      await nextTick();
      syncAllIndicators();
    }
  );

  onBeforeUnmount(() => resizeObserver?.disconnect());
</script>

<template>
  <aside
    class="v14-rail"
    data-testid="v14-side-rail"
    :aria-label="t('web.layout.dashboard_navigation')">
    <!-- Theme Selector Group: Claro · Oscuro · El del PC -->
    <div
      ref="themeGroupRef"
      class="v14-rail-group v14-rail-group--theme"
      role="group"
      :aria-label="t('web.COMMON.theme')"
      data-testid="v14-rail-theme-group">
      <span ref="themeIndRef" class="v14-rail-ind v14-rail-ind--soft" aria-hidden="true" />
      <button
        v-for="(opt, idx) in themeOptions"
        :key="opt.mode"
        type="button"
        :data-rail-mode="opt.mode"
        :data-testid="`rail-theme-${opt.mode}`"
        :data-tip="opt.label"
        :aria-label="opt.label"
        :aria-pressed="themePreference === opt.mode"
        :class="['v14-rail-btn', themePreference === opt.mode ? 'on' : '']"
        :style="{ '--i': idx }"
        @click="handleThemeClick(opt.mode, $event)">
        <V14Icon :name="opt.icon" :size="20" :class="opt.icClass" />
      </button>
    </div>

    <!-- Main Navigation Group (also serves as floating bottom dock on mobile <=720px) -->
    <nav
      v-if="railModules.length > 0"
      ref="mainGroupRef"
      class="v14-rail-group v14-rail-group--main"
      :aria-label="t('web.layout.main_navigation')"
      data-testid="v14-rail-main-group">
      <span ref="mainIndRef" class="v14-rail-ind" aria-hidden="true" />
      <router-link
        v-for="(item, idx) in railModules"
        :key="item.id"
        :to="item.to"
        :data-rail-id="item.id"
        :data-testid="`rail-nav-${item.id}`"
        :data-tip="t(item.labelKey)"
        :aria-label="t(item.labelKey)"
        :aria-current="activeRailId === item.id ? 'page' : undefined"
        :class="['v14-rail-btn', activeRailId === item.id ? 'on' : '']"
        :style="{ '--i': idx + 3 }">
        <V14Icon :name="item.icon" :size="20" />
      </router-link>
    </nav>

    <!-- Footer Actions Group (Help, Feedback, Logout) -->
    <div
      v-if="!isCustomDomain || authenticated"
      ref="footGroupRef"
      class="v14-rail-group v14-rail-group--foot"
      data-testid="v14-rail-foot-group">
      <span ref="footIndRef" class="v14-rail-ind" aria-hidden="true" />
      <router-link
        v-if="!isCustomDomain"
        to="/help"
        data-rail-foot="help"
        :data-tip="t('web.TITLES.help')"
        :aria-label="t('web.TITLES.help')"
        :class="['v14-rail-btn', activeFootId === 'help' ? 'on' : '']"
        :style="{ '--i': 10 }">
        <V14Icon name="help" :size="20" />
      </router-link>
      <router-link
        v-if="!isCustomDomain"
        to="/feedback"
        data-rail-foot="feedback"
        :data-tip="t('web.TITLES.feedback')"
        :aria-label="t('web.TITLES.feedback')"
        :class="['v14-rail-btn', activeFootId === 'feedback' ? 'on' : '']"
        :style="{ '--i': 11 }">
        <V14Icon name="chat" :size="20" />
      </router-link>
      <button
        v-if="authenticated"
        type="button"
        :data-tip="t('web.COMMON.header_logout')"
        :aria-label="t('web.COMMON.header_logout')"
        class="v14-rail-btn"
        :style="{ '--i': 12 }"
        data-testid="rail-logout-btn"
        @click="() => logout()">
        <V14Icon name="logout" :size="20" />
      </button>
    </div>
  </aside>
</template>
