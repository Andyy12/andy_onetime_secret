<!-- src/shared/components/layout/TransactionalHeader.vue -->

<script setup lang="ts">
  import MastHead from '@/shared/components/layout/MastHead.vue';
  import V14TopNavPill from '@/shared/components/v14/V14TopNavPill.vue';
  import V14TopToolsPill from '@/shared/components/v14/V14TopToolsPill.vue';
  import { useHeaderEnabled } from '@/shared/composables/useHeaderEnabled';
  import type { V14ModuleItem } from '@/shared/config/v14-navigation';
  import { useAuthStore } from '@/shared/stores/authStore';
  import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
  import type { LayoutProps } from '@/types/ui/layouts';
  import { storeToRefs } from 'pinia';
  import { computed } from 'vue';
  import { useI18n } from 'vue-i18n';

  const { t } = useI18n();

  interface Props extends LayoutProps {
    v14Modules?: V14ModuleItem[];
  }

  const props = withDefaults(defineProps<Props>(), {
    displayHeader: true,
    displayMasthead: true,
    displayNavigation: true,
    colonel: false,
    v14Modules: undefined,
  });

  const authStore = useAuthStore();
  const bootstrapStore = useBootstrapStore();
  const { authentication, homepage_config } = storeToRefs(bootstrapStore);

  const isUserPresent = computed(() => authStore.isUserPresent);
  const { headerEnabled } = useHeaderEnabled();

  const showDomainSignup = computed(() => homepage_config.value?.signup_enabled !== false);
  const showDomainSignin = computed(() => homepage_config.value?.signin_enabled !== false);

  const showMinimalNav = computed(
    () => !props.displayMasthead && props.displayNavigation && !isUserPresent.value
  );
</script>

<template>
  <header v-if="displayHeader && headerEnabled" class="w-full">
    <MastHead v-if="displayMasthead" v-bind="props">
      <template v-if="v14Modules && displayNavigation" #center-nav>
        <V14TopNavPill :modules="v14Modules" />
      </template>

      <template v-if="v14Modules" #tools>
        <V14TopToolsPill :authenticated="isUserPresent" />
      </template>
    </MastHead>

    <nav
      v-else-if="showMinimalNav"
      role="navigation"
      :aria-label="t('web.layout.main_navigation')"
      class="mx-auto flex w-full max-w-xl justify-end font-brand text-sm sm:text-base">
      <template v-if="authentication?.enabled">
        <router-link
          v-if="authentication?.signup && showDomainSignup"
          to="/signup"
          :title="t('web.homepage.signup_individual_and_business_plans')"
          data-testid="header-signup-link"
          class="v14-btn v14-btn--solid font-semibold">
          {{ t('web.COMMON.header_create_account') }}
        </router-link>
        <span
          v-if="
            authentication?.signup &&
            showDomainSignup &&
            authentication?.signin &&
            showDomainSignin
          "
          class="mx-2 opacity-40"
          aria-hidden="true"
          role="separator">
          |
        </span>
        <router-link
          v-if="authentication?.signin && showDomainSignin"
          to="/signin"
          :title="t('web.homepage.log_in_to_onetime_secret')"
          data-testid="header-signin-link"
          class="v14-btn">
          {{ t('web.COMMON.header_sign_in') }}
        </router-link>
      </template>
    </nav>
  </header>
</template>
