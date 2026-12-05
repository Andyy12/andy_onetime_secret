<!-- src/apps/secret/components/conceal/HomepageTaglines.vue -->

<script setup lang="ts">
  import { computed } from 'vue';
  import { useI18n } from 'vue-i18n';

  const { t } = useI18n();
  const words = computed(() => t('web.homepage.tagline2').trim().split(/\s+/).filter(Boolean));
</script>

<template>
  <div class="mb-7 flex flex-col items-start text-left">
    <h1
      class="font-brand text-[clamp(26px,3vw,36px)] font-semibold leading-[1.15] tracking-[-0.03em] text-balance"
      style="color: var(--ink)">
      <template v-for="(word, idx) in words" :key="`${word}-${idx}`">
        <span class="v14-word" :style="{ '--i': idx }">{{ word }}</span>
        <span v-if="idx < words.length - 1">{{ ' ' }}</span>
      </template>
    </h1>
    <p
      class="v14-rv mt-2.5 max-w-[65ch] text-[15px] leading-relaxed"
      style="--i: 2; color: var(--muted)">
      {{ t('web.homepage.tagline1') }}
    </p>
  </div>
</template>
