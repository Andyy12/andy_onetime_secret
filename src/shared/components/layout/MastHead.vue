<!-- src/shared/components/layout/MastHead.vue -->

<script setup lang="ts">
  import BrandMark from '@/shared/components/logos/BrandMark.vue';
  import DefaultLogo from '@/shared/components/logos/DefaultLogo.vue';
  import UserMenu from '@/shared/components/navigation/UserMenu.vue';
  import { useHeaderEnabled } from '@/shared/composables/useHeaderEnabled';
  import { DEFAULT_LOGO_COMPONENT } from '@/shared/constants/brand';
  import { useAuthStore } from '@/shared/stores/authStore';
  import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
  import { useProductIdentity } from '@/shared/stores/identityStore';
  import type { LayoutProps } from '@/types/ui/layouts';
  import { storeToRefs } from 'pinia';
  import { computed, onMounted, shallowRef, watch, type Component } from 'vue';
  import { useI18n } from 'vue-i18n';

  const authStore = useAuthStore();
  const bootstrapStore = useBootstrapStore();
  const { authentication, awaiting_mfa, email, cust, ui } = storeToRefs(bootstrapStore);

  const identityStore = useProductIdentity();
  const {
    productName,
    displayName,
    showPlatformIdentity,
    installLogoUri,
    installLogoAlt,
    logoSource,
    logoDarkSource,
  } = storeToRefs(identityStore);

  const props = withDefaults(defineProps<LayoutProps>(), {
    displayMasthead: true,
    displayNavigation: true,
    colonel: false,
  });

  const isColonel = computed(() => cust.value?.role === 'colonel');
  const isUserPresent = computed(() => authStore.isUserPresent);
  const { t } = useI18n();

  const headerConfig = computed(() => ui.value?.header);
  const DEFAULT_LOGO = DEFAULT_LOGO_COMPONENT;

  const getLogoUrl = () => props.logo?.url || logoSource.value;
  const getLogoDarkUrl = () => (props.logo?.url ? null : logoDarkSource.value);
  const getLogoAlt = () =>
    props.logo?.alt ||
    installLogoAlt.value ||
    (showPlatformIdentity.value
      ? t('web.homepage.one_time_secret_literal', { product_name: productName.value })
      : displayName.value);
  const getLogoHref = () => props.logo?.href || headerConfig.value?.logo?.href || '/';

  const isCustomStaticLogo = computed(() => !!installLogoUri.value);
  const isProminentLogo = computed(() => headerConfig.value?.logo?.prominent === true);

  const getLogoSize = () => {
    if (props.logo?.size) return props.logo.size;
    if (isProminentLogo.value) return isUserPresent.value ? 80 : 160;
    if (isCustomStaticLogo.value) return 28;
    return isUserPresent.value ? 40 : 48;
  };

  const getShowSiteName = () => {
    if (props.logo?.showSiteName != null) return props.logo.showSiteName;
    if (!showPlatformIdentity.value) return false;
    const showName = headerConfig.value?.logo?.show_name;
    if (showName != null) return showName;
    return !isCustomStaticLogo.value;
  };

  const getSiteName = () =>
    props.logo?.siteName ||
    t('web.homepage.one_time_secret_literal', { product_name: productName.value });
  const getAriaLabel = () => props.logo?.ariaLabel;
  const getIsColonelArea = () => props.logo?.isColonelArea ?? props.colonel;

  const logoConfig = computed(() => ({
    url: getLogoUrl(),
    darkUrl: getLogoDarkUrl(),
    alt: getLogoAlt(),
    href: getLogoHref(),
    size: getLogoSize(),
    showSiteName: getShowSiteName(),
    siteName: getSiteName(),
    ariaLabel: getAriaLabel(),
    isColonelArea: getIsColonelArea(),
  }));

  const hasExplicitImgSize = computed(
    () => typeof props.logo?.size === 'number' && props.logo.size > 0
  );

  const imgHeightClass = computed(() => {
    if (hasExplicitImgSize.value) return null;
    if (isProminentLogo.value) return isUserPresent.value ? 'h-20' : 'h-24 sm:h-40';
    if (isCustomStaticLogo.value) return 'h-7';
    return isUserPresent.value ? 'h-10' : 'h-12';
  });

  const imgInlineStyle = computed(() =>
    hasExplicitImgSize.value ? { height: `${props.logo!.size}px` } : undefined
  );

  const { headerEnabled, navigationEnabled } = useHeaderEnabled();

  const isVueComponent = computed(() => logoConfig.value.url.endsWith('.vue'));
  const logoComponent = shallowRef<Component | null>(
    isVueComponent.value && logoConfig.value.url === DEFAULT_LOGO ? DefaultLogo : null
  );

  const loadDefaultLogo = async (originalUrl: string) => {
    if (originalUrl === DEFAULT_LOGO) {
      logoComponent.value = null;
      return;
    }
    try {
      const defaultComponent = DEFAULT_LOGO.replace('.vue', '');
      const module = await import(`@/shared/components/logos/${defaultComponent}.vue`);
      logoComponent.value = module.default;
    } catch (fallbackError) {
      console.error(`Failed to load fallback logo: ${DEFAULT_LOGO}`, fallbackError);
      logoComponent.value = null;
    }
  };

  const loadLogoComponent = async (logoUrl: string) => {
    if (!logoUrl.endsWith('.vue')) {
      logoComponent.value = null;
      return;
    }
    const componentName = logoUrl.replace('.vue', '');
    try {
      const module = await import(`@/shared/components/logos/${componentName}.vue`);
      logoComponent.value = module.default;
    } catch (error) {
      console.warn(`Failed to load logo component: ${logoUrl}`, error);
      await loadDefaultLogo(logoUrl);
    }
  };

  watch(() => logoConfig.value.url, loadLogoComponent, { immediate: true });

  onMounted(async () => {
    try {
      await bootstrapStore.refresh();
    } catch (error) {
      console.warn('Failed to refresh bootstrap state:', error);
    }
  });
</script>

<template>
  <div v-if="headerEnabled" class="w-full">
    <div class="v14-topbar">
      <!-- Pill 1: Brand Lockup (GoDatalize color on light, white on dark, never redrawn) -->
      <div class="shrink-0">
        <div v-if="isVueComponent" class="v14-pill v14-brand-pill">
          <component
            :is="logoComponent"
            v-if="logoComponent"
            id="logo"
            v-bind="logoConfig"
            :is-user-present="isUserPresent"
            class="v14-brand-mark transition-transform" />
        </div>
        <div v-else>
          <a
            :href="logoConfig.href"
            data-testid="header-logo-link"
            class="v14-pill v14-brand-pill"
            :aria-label="
              logoConfig.showSiteName && isCustomStaticLogo
                ? `${logoConfig.alt} ${logoConfig.siteName}`
                : logoConfig.alt
            ">
            <span class="v14-brand-mark flex items-center">
              <BrandMark
                id="logo"
                :logo-uri="logoConfig.url"
                :logo-dark-uri="logoConfig.darkUrl"
                :alt="logoConfig.alt"
                :img-class="['w-auto object-contain transition-transform', imgHeightClass]"
                :img-style="imgInlineStyle"
                :height="logoConfig.size" />
            </span>
            <span
              v-if="logoConfig.showSiteName && isCustomStaticLogo"
              class="v14-brand-word flex items-center gap-3">
              <span
                class="h-5 w-px"
                style="background: var(--line-2)"
                aria-hidden="true"></span>
              <span class="font-brand text-lg font-semibold leading-tight" style="color: var(--ink-2)">
                {{ logoConfig.siteName }}
              </span>
            </span>
            <span
              v-else-if="logoConfig.showSiteName"
              class="v14-brand-word font-brand text-lg font-bold leading-tight">
              {{ logoConfig.siteName }}
            </span>
          </a>
        </div>
      </div>

      <!-- Optional Pill 2: Center Module Navigation Pill -->
      <slot name="center-nav"></slot>

      <!-- Context Switchers slot (preserves MastHead contract) -->
      <div
        v-if="isUserPresent && $slots['context-switchers']"
        class="flex min-w-0 items-center gap-2 sm:gap-3">
        <slot name="context-switchers"></slot>
      </div>

      <!-- Optional Pill 3: Tools Pill (Ctrl+K, Activity, Theme) -->
      <slot name="tools"></slot>

      <!-- Pill 4: User Menu Pill or Guest Sign Up / Sign In Pill -->
      <nav
        v-if="displayNavigation && navigationEnabled"
        role="navigation"
        :aria-label="t('web.layout.main_navigation')"
        :class="[$slots['center-nav'] ? '' : 'ml-auto', 'flex shrink-0 items-center justify-end gap-2 font-brand text-sm sm:text-base']">
        <template v-if="isUserPresent">
          <UserMenu
            :cust="cust"
            :email="email"
            :colonel="isColonel"
            :awaiting-mfa="awaiting_mfa" />
        </template>

        <template v-else>
          <div
            v-if="authentication?.enabled && (authentication?.signup || authentication?.signin)"
            class="v14-pill gap-2 px-2.5">
            <router-link
              v-if="authentication?.signup"
              to="/signup"
              :title="t('web.homepage.signup_individual_and_business_plans')"
              class="v14-btn v14-btn--solid font-semibold"
              data-testid="header-signup-cta">
              {{ t('web.COMMON.header_create_account') }}
            </router-link>
            <span
              v-if="authentication?.signup && authentication?.signin"
              class="sr-only"
              aria-hidden="true"
              role="separator">
              |
            </span>
            <router-link
              v-if="authentication?.signin"
              to="/signin"
              :title="t('web.homepage.log_in_to_onetime_secret', { product_name: productName })"
              data-testid="header-signin-link"
              class="v14-btn">
              {{ t('web.COMMON.header_sign_in') }}
            </router-link>
          </div>
        </template>
      </nav>
    </div>
  </div>
</template>
