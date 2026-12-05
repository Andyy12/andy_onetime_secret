<!-- src/shared/components/layout/ManagementHeader.vue -->

<script setup lang="ts">
  import MastHead from '@/shared/components/layout/MastHead.vue';
  import ImprovedPrimaryNav from '@/shared/components/navigation/ImprovedPrimaryNav.vue';
  import V14TopNavPill from '@/shared/components/v14/V14TopNavPill.vue';
  import V14TopToolsPill from '@/shared/components/v14/V14TopToolsPill.vue';
  import { useHeaderEnabled } from '@/shared/composables/useHeaderEnabled';
  import type { V14ModuleItem } from '@/shared/config/v14-navigation';
  import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
  import type { LayoutProps } from '@/types/ui/layouts';
  import { storeToRefs } from 'pinia';

  interface Props extends LayoutProps {
    v14Modules?: V14ModuleItem[];
  }

  const props = withDefaults(defineProps<Props>(), {
    displayMasthead: true,
    displayNavigation: true,
    displayPrimaryNav: true,
    colonel: false,
    v14Modules: undefined,
  });

  const bootstrapStore = useBootstrapStore();
  const { authenticated } = storeToRefs(bootstrapStore);
  const { headerEnabled } = useHeaderEnabled();
</script>

<template>
  <header v-if="headerEnabled" class="w-full">
    <MastHead v-if="displayMasthead" v-bind="props">
      <template v-if="v14Modules && displayNavigation" #center-nav>
        <V14TopNavPill :modules="v14Modules" />
      </template>

      <template v-if="$slots.default" #context-switchers>
        <slot></slot>
      </template>

      <template v-if="v14Modules" #tools>
        <V14TopToolsPill :authenticated="!!authenticated" />
      </template>
    </MastHead>

    <div
      v-if="!v14Modules && authenticated && displayNavigation && displayPrimaryNav"
      class="hidden md:block">
      <ImprovedPrimaryNav />
    </div>
  </header>
</template>
