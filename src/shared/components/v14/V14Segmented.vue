<!-- src/shared/components/v14/V14Segmented.vue -->
<script setup lang="ts">
  import { readIndicatorSnapshot, writeIndicatorSnapshot } from '@/shared/config/v14-navigation';
  import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';

  export interface SegmentedOption {
    key: string;
    label: string;
    count?: number | null;
    to?: string;
  }

  const props = withDefaults(
    defineProps<{
      items: SegmentedOption[];
      modelValue: string;
      ariaLabel?: string;
      storageKey?: string;
    }>(),
    {
      ariaLabel: undefined,
      storageKey: undefined,
    }
  );

  const emit = defineEmits<{
    (e: 'update:modelValue', value: string): void;
  }>();

  const wrapRef = ref<HTMLElement | null>(null);
  const thumbRef = ref<HTMLElement | null>(null);
  let observer: ResizeObserver | null = null;

  const placeThumb = () => {
    const wrap = wrapRef.value;
    const thumb = thumbRef.value;
    if (!wrap || !thumb) return;
    const selector = `[data-seg-key="${CSS?.escape ? CSS.escape(props.modelValue) : props.modelValue}"]`;
    const activeEl = wrap.querySelector<HTMLElement>(selector);
    if (!activeEl) {
      thumb.style.opacity = '0';
      return;
    }
    const w = activeEl.offsetWidth;
    const x = activeEl.offsetLeft;
    thumb.style.opacity = '1';
    thumb.style.width = `${w}px`;
    thumb.style.transform = `translateX(${x}px)`;
    if (props.storageKey) {
      writeIndicatorSnapshot(props.storageKey, { x, y: 0, w, h: activeEl.offsetHeight });
    }
  };

  onMounted(async () => {
    if (props.storageKey && thumbRef.value) {
      const prev = readIndicatorSnapshot(props.storageKey);
      if (prev) {
        thumbRef.value.style.transition = 'none';
        thumbRef.value.style.width = `${prev.w}px`;
        thumbRef.value.style.transform = `translateX(${prev.x}px)`;
        // Force reflow so the subsequent placement glides from the previous tab's position
        void thumbRef.value.offsetWidth;
        thumbRef.value.style.transition = '';
      }
    }
    await nextTick();
    placeThumb();
    if (typeof ResizeObserver !== 'undefined' && wrapRef.value) {
      observer = new ResizeObserver(placeThumb);
      observer.observe(wrapRef.value);
    }
  });

  watch(
    () => [props.modelValue, props.items.length],
    async () => {
      await nextTick();
      placeThumb();
    }
  );

  onBeforeUnmount(() => observer?.disconnect());
</script>

<template>
  <div
    ref="wrapRef"
    class="v14-seg"
    role="tablist"
    :aria-label="ariaLabel">
    <span ref="thumbRef" class="v14-seg-thumb" aria-hidden="true" />
    <template v-for="item in items" :key="item.key">
      <router-link
        v-if="item.to"
        :to="item.to"
        :data-seg-key="item.key"
        role="tab"
        :aria-selected="modelValue === item.key"
        :class="['v14-seg-btn', modelValue === item.key ? 'on' : '']"
        @click="emit('update:modelValue', item.key)">
        <slot name="item" :item="item">
          <span>{{ item.label }}</span>
        </slot>
      </router-link>
      <button
        v-else
        type="button"
        role="tab"
        :data-seg-key="item.key"
        :aria-selected="modelValue === item.key"
        :class="['v14-seg-btn', modelValue === item.key ? 'on' : '']"
        @click="emit('update:modelValue', item.key)">
        <slot name="item" :item="item">
          <span>{{ item.label }}</span>
        </slot>
      </button>
    </template>
  </div>
</template>
