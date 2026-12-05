<!-- src/shared/components/v14/V14PageHead.vue -->
<script setup lang="ts">
  import { computed } from 'vue';

  const props = defineProps<{
    title: string;
    subtitle?: string;
    headingId?: string;
  }>();

  const words = computed(() => props.title.trim().split(/\s+/).filter(Boolean));
</script>

<template>
  <header class="v14-page-head">
    <div>
      <h1 :id="headingId" :aria-label="title">
        <span
          v-for="(word, idx) in words"
          :key="`${word}-${idx}`"
          class="v14-word"
          :style="{ '--i': idx }"
          aria-hidden="true">
          {{ word }}{{ idx < words.length - 1 ? '\u00A0' : '' }}
        </span>
      </h1>
      <p
        v-if="subtitle"
        class="v14-rv"
        :style="{ '--i': words.length }">
        {{ subtitle }}
      </p>
    </div>
    <div
      v-if="$slots.default"
      class="v14-page-actions v14-rv"
      :style="{ '--i': words.length + 1 }">
      <slot />
    </div>
  </header>
</template>
