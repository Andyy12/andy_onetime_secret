<!-- src/shared/components/v14/V14CountUp.vue -->
<script setup lang="ts">
  import { animateTextNodeNumber } from '@/shared/composables/useMotion';
  import { onBeforeUnmount, onMounted, ref, watch } from 'vue';
  import { useI18n } from 'vue-i18n';

  const props = withDefaults(
    defineProps<{
      value: number;
      duration?: number;
      delay?: number;
      decimals?: number;
      prefix?: string;
      suffix?: string;
    }>(),
    {
      duration: 1100,
      delay: 120,
      decimals: 0,
      prefix: '',
      suffix: '',
    }
  );

  const { locale } = useI18n();
  const rootRef = ref<HTMLElement | null>(null);
  let stopAnim: (() => void) | null = null;

  const run = () => {
    stopAnim?.();
    stopAnim = animateTextNodeNumber(rootRef.value, props.value, {
      duration: props.duration,
      delay: props.delay,
      locale: locale.value,
      decimals: props.decimals,
      prefix: props.prefix,
      suffix: props.suffix,
    });
  };

  onMounted(run);
  watch(() => [props.value, locale.value], run);
  onBeforeUnmount(() => stopAnim?.());
</script>

<template>
  <span ref="rootRef" class="tabular-nums">0<slot /></span>
</template>
