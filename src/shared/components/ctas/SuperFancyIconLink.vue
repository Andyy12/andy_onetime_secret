<!-- src/shared/components/ctas/SuperFancyIconLink.vue -->

<script setup lang="ts">
defineProps<{
  text?: string;
  to: string;
  ariaLabel: string;
}>();
</script>

<template>
  <router-link
    :to="to"
    :aria-label="ariaLabel"
    class="v14-btn v14-btn--accent v14-btn--sm">
    <svg
      xmlns="http://www.w3.org/2000/svg"
      class="size-4"
      viewBox="0 0 20 20"
      fill="currentColor">
      <path
        fill-rule="evenodd"
        d="M11.3 1.046A1 1 0 0112 2v5h4a1 1 0 01.82 1.573l-7 10A1 1 0 018 18v-5H4a1 1 0 01-.82-1.573l7-10a1 1 0 011.12-.38z"
        clip-rule="evenodd" />
    </svg>
    <span v-if="text">{{ text }}</span>
  </router-link>
</template>
