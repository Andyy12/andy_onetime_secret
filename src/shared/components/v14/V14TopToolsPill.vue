<!-- src/shared/components/v14/V14TopToolsPill.vue -->
<script setup lang="ts">
  import V14Icon from '@/shared/components/v14/V14Icon.vue';
  import { useCommandPalette } from '@/shared/composables/useCommandPalette';
  import { useTheme } from '@/shared/composables/useTheme';
  import { useLocalReceiptStore } from '@/shared/stores/localReceiptStore';
  import { elementCenter } from '@/shared/utils/themeTransition';
  import { computed, onBeforeUnmount, onMounted, ref } from 'vue';
  import { useI18n } from 'vue-i18n';
  import { useRouter } from 'vue-router';

  withDefaults(
    defineProps<{
      authenticated?: boolean;
    }>(),
    {
      authenticated: false,
    }
  );

  const { t } = useI18n();
  const router = useRouter();
  const { openPalette } = useCommandPalette();
  const { isDarkMode, toggleDarkMode } = useTheme();
  const localReceiptStore = useLocalReceiptStore();

  const openPop = ref<'activity' | null>(null);
  const toolsRef = ref<HTMLElement | null>(null);

  const recentItems = computed(() => (localReceiptStore.recentReceipts ?? []).slice(0, 5));
  const hasRecent = computed(() => recentItems.value.length > 0);

  const toggleActivity = () => {
    openPop.value = openPop.value === 'activity' ? null : 'activity';
  };

  const closePop = () => {
    openPop.value = null;
  };

  const handleOutside = (event: MouseEvent) => {
    if (toolsRef.value && !toolsRef.value.contains(event.target as Node)) {
      closePop();
    }
  };

  const handleEscape = (event: KeyboardEvent) => {
    if (event.key === 'Escape') closePop();
  };

  const handleQuickTheme = (event: MouseEvent) => {
    toggleDarkMode(elementCenter(event.currentTarget as HTMLElement));
  };

  onMounted(() => {
    document.addEventListener('pointerdown', handleOutside);
    document.addEventListener('keydown', handleEscape);
  });

  onBeforeUnmount(() => {
    document.removeEventListener('pointerdown', handleOutside);
    document.removeEventListener('keydown', handleEscape);
  });
</script>

<template>
  <div ref="toolsRef" class="v14-pill v14-tools" data-testid="v14-top-tools">
    <!-- Ctrl+K Command Palette Search Trigger -->
    <button
      type="button"
      class="v14-tool"
      data-testid="v14-palette-trigger"
      :aria-label="t('web.v14.search_shortcut')"
      :title="t('web.v14.search_shortcut')"
      :style="{ '--i': 0 }"
      @click="openPalette">
      <V14Icon name="search" :size="20" />
    </button>

    <!-- Recent Secret Activity Popover -->
    <div v-if="authenticated" class="v14-anchor">
      <button
        type="button"
        :class="['v14-tool', openPop === 'activity' ? 'on' : '']"
        data-testid="v14-activity-trigger"
        :aria-label="t('web.v14.activity_popover_title')"
        :aria-expanded="openPop === 'activity'"
        :style="{ '--i': 1 }"
        @click="toggleActivity">
        <V14Icon name="bell" :size="20" />
        <i v-if="hasRecent" class="v14-bell-dot" aria-hidden="true" />
      </button>

      <div
        v-if="openPop === 'activity'"
        class="v14-pop w-80"
        role="menu"
        data-testid="v14-activity-popover">
        <div class="flex items-center justify-between px-3 py-2">
          <strong class="text-sm font-semibold" style="color: var(--ink)">
            {{ t('web.v14.activity_popover_title') }}
          </strong>
          <span
            v-if="recentItems.length > 0"
            class="v14-pill-tag accent">
            {{ recentItems.length }}
          </span>
        </div>

        <div v-if="recentItems.length === 0" class="px-3 py-6 text-center text-xs" style="color: var(--muted)">
          {{ t('web.v14.activity_empty') }}
        </div>

        <div v-else class="flex flex-col gap-1">
          <button
            v-for="(rec, idx) in recentItems"
            :key="rec.id"
            type="button"
            class="v14-menu-item v14-rv"
            :style="{ '--i': idx }"
            @click="
              closePop();
              router.push(`/receipt/${rec.receiptExtid}`);
            ">
            <span
              class="grid size-8 shrink-0 place-items-center rounded-full"
              style="background: var(--acento-soft); color: var(--acento)">
              <V14Icon name="lock" :size="15" />
            </span>
            <span class="flex min-w-0 flex-1 flex-col">
              <strong class="truncate text-xs font-medium" style="color: var(--ink)">
                {{ rec.memo || rec.receiptShortid || rec.secretShortid }}
              </strong>
              <small class="truncate font-mono text-[11px]" style="color: var(--muted)">
                {{ rec.shareDomain || '/receipt' }}
              </small>
            </span>
            <V14Icon name="arrowRight" :size="14" style="color: var(--muted)" />
          </button>
        </div>

        <button
          type="button"
          class="mt-2 flex h-9 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-medium transition-colors"
          style="background: var(--soft); color: var(--ink)"
          @click="
            closePop();
            router.push('/recent');
          ">
          {{ t('web.v14.activity_view_all') }}
          <V14Icon name="arrowRight" :size="14" />
        </button>
      </div>
    </div>

    <!-- Quick Liquid Theme Switch Button (handy on mobile & guest views where rail theme group hides) -->
    <button
      type="button"
      class="v14-tool"
      data-testid="v14-quick-theme-btn"
      :aria-label="t('web.layout.toggle_dark_mode')"
      :title="t('web.layout.toggle_dark_mode')"
      :style="{ '--i': 2 }"
      @click="handleQuickTheme">
      <V14Icon :name="isDarkMode ? 'moon' : 'sun'" :size="20" />
    </button>
  </div>
</template>
