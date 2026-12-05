<!-- src/shared/components/navigation/UserMenu.vue -->

<script setup lang="ts">
  import FancyIcon from '@/shared/components/ctas/FancyIcon.vue';
  import OIcon from '@/shared/components/icons/OIcon.vue';
  import PlanPreviewModal from '@/shared/components/modals/PlanPreviewModal.vue';
  import V14Icon from '@/shared/components/v14/V14Icon.vue';
  import { useAuth } from '@/shared/composables/useAuth';
  import { useDomainContext } from '@/shared/composables/useDomainContext';
  import { useMotion } from '@/shared/composables/useMotion';
  import { usePreviewPlanMode } from '@/shared/composables/usePreviewPlanMode';
  import { useScopeSwitcherVisibility } from '@/shared/composables/useScopeSwitcherVisibility';
  import { useTheme, type ThemePreference } from '@/shared/composables/useTheme';
  import { type Customer } from '@/schemas/shapes/v3';
  import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
  import { useProductIdentity } from '@/shared/stores/identityStore';
  import { useOrganizationStore } from '@/shared/stores/organizationStore';
  import { elementCenter } from '@/shared/utils/themeTransition';
  import { ENTITLEMENTS } from '@/types/organization';
  import { storeToRefs } from 'pinia';
  import { computed, onMounted, onUnmounted, ref } from 'vue';
  import { useI18n } from 'vue-i18n';

  const copyToClipboard = async (text: string, fieldName: string) => {
    try {
      await navigator.clipboard.writeText(text);
      showCopyFeedback(fieldName);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = text;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      showCopyFeedback(fieldName);
    }
  };

  const copiedField = ref<string | null>(null);
  const showCopyFeedback = (fieldName: string) => {
    copiedField.value = fieldName;
    setTimeout(() => {
      copiedField.value = null;
    }, 1500);
  };

  const props = defineProps<{
    cust: Customer | null;
    email?: string;
    colonel?: boolean;
    awaitingMfa?: boolean;
  }>();

  const { t } = useI18n();
  const { logout } = useAuth();
  const { isDarkMode, themePreference, setThemePreference, toggleDarkMode } = useTheme();
  const { reduceMotion, toggleReduceMotion, replayIntro } = useMotion();

  const isPlanPreviewModalOpen = ref(false);
  const { isPreviewModeActive } = usePreviewPlanMode();

  const bootstrapStore = useBootstrapStore();
  const { billing_enabled } = storeToRefs(bootstrapStore);

  const { isCustom } = storeToRefs(useProductIdentity());
  const organizationStore = useOrganizationStore();
  const { currentOrganization } = storeToRefs(organizationStore);

  const userRole = computed(() => currentOrganization.value?.current_user_role || null);
  const orgExtid = computed(() => currentOrganization.value?.extid || null);

  const orgActivityPath = computed(() =>
    orgExtid.value ? `/org/${orgExtid.value}/activity` : null
  );

  const isCustomDomainMember = computed(
    () => isCustom.value && !!userRole.value && userRole.value === 'member'
  );

  const isElevatedRole = computed(
    () => userRole.value === 'owner' || userRole.value === 'admin'
  );

  const { isSoloDefaultContext } = useScopeSwitcherVisibility();

  const hasManageOrgs = computed(() => {
    const ents = currentOrganization.value?.entitlements;
    return Array.isArray(ents) && ents.includes(ENTITLEMENTS.MANAGE_ORGS);
  });

  type IdentityChip = 'role' | 'free' | 'hidden';
  const identityChip = computed<IdentityChip>(() => {
    if (!isElevatedRole.value || props.awaitingMfa) return 'hidden';
    if (!isSoloDefaultContext.value) return 'role';
    if (!billing_enabled.value) return 'hidden';
    return hasManageOrgs.value ? 'role' : 'free';
  });

  const { currentContext, isContextActive } = useDomainContext();
  const showDomainContext = computed(() => isContextActive.value && !props.awaitingMfa);

  const isOpen = ref(false);
  const menuRef = ref<HTMLElement | null>(null);

  interface MenuItem {
    id: string;
    to?: string;
    href?: string;
    label: string;
    icon: {
      collection: string;
      name: string;
    };
    variant?: 'default' | 'caution' | 'danger' | 'cta';
    condition?: () => boolean;
    onClick?: () => void | Promise<void>;
  }

  const openPlanPreviewModal = () => {
    isPlanPreviewModalOpen.value = true;
    closeMenu();
  };

  const closePlanPreviewModal = () => {
    isPlanPreviewModalOpen.value = false;
  };

  const handleLogout = async () => {
    closeMenu();
    await logout();
  };

  const menuItems = computed<MenuItem[]>(() => [
    {
      id: 'mfa-verify',
      to: '/mfa-verify',
      label: t('web.auth.complete_mfa_verification'),
      icon: { collection: 'heroicons', name: 'shield-check-solid' },
      variant: 'caution' as const,
      condition: () => props.awaitingMfa,
    },
    {
      id: 'dashboard',
      to: '/dashboard',
      label: t('web.TITLES.dashboard'),
      icon: { collection: 'heroicons', name: 'shield-check-solid' },
      condition: () => !props.awaitingMfa,
    },
    {
      id: 'domains',
      to: '/domains',
      label: t('web.organizations.tabs.domains'),
      icon: { collection: 'heroicons', name: 'globe-alt' },
      condition: () => !props.awaitingMfa,
    },
    {
      id: 'activity',
      to: orgActivityPath.value ?? undefined,
      label: t('web.organizations.tabs.activity'),
      icon: { collection: 'heroicons', name: 'clock' },
      condition: () => !props.awaitingMfa && !!orgActivityPath.value && isElevatedRole.value,
    },
    {
      id: 'billing',
      to: '/billing',
      label: t('web.navigation.billing'),
      icon: { collection: 'heroicons', name: 'credit-card' },
      condition: () => !props.awaitingMfa && !!billing_enabled.value && userRole.value === 'owner',
    },
    {
      id: 'account',
      to: '/account',
      label: t('web.TITLES.account'),
      icon: { collection: 'heroicons', name: 'cog-6-tooth-solid' },
      condition: () => !props.awaitingMfa,
    },
    {
      id: 'colonel',
      href: '/colonel',
      label: t('web.colonel.admin'),
      icon: { collection: 'mdi', name: 'star' },
      condition: () => !props.awaitingMfa && props.colonel && !isCustomDomainMember.value,
    },
    {
      id: 'test-plan',
      label: t('web.colonel.previewPlanMode'),
      icon: { collection: 'heroicons', name: 'beaker' },
      variant: isPreviewModeActive.value ? 'caution' : 'default',
      condition: () => !props.awaitingMfa && props.colonel && !isCustomDomainMember.value,
      onClick: openPlanPreviewModal,
    },
    {
      id: 'help',
      href: 'https://docs.onetimesecret.com',
      label: t('web.TITLES.help'),
      icon: { collection: 'heroicons', name: 'question-mark-circle' },
      condition: () => !props.awaitingMfa,
    },
    {
      id: 'feedback',
      to: '/feedback',
      label: t('web.TITLES.feedback'),
      icon: { collection: 'heroicons', name: 'chat-bubble-bottom-center-text' },
      condition: () => !props.awaitingMfa && !isCustomDomainMember.value,
    },
    {
      id: 'logout',
      label: t('web.COMMON.header_logout'),
      icon: { collection: 'heroicons', name: 'arrow-right-on-rectangle-solid' },
      variant: 'danger' as const,
      onClick: handleLogout,
    },
  ]);

  const visibleMenuItems = computed(() =>
    menuItems.value.filter((item) => item.condition?.() ?? true)
  );

  const shouldShowDividerBefore = (item: MenuItem, index: number): boolean => {
    if (index === 0) return false;
    if (visibleMenuItems.value[index - 1]?.id === 'mfa-verify') return true;
    if (item.id === 'upgrade' || item.id === 'colonel') return true;
    if (item.id === 'help') return true;
    if (item.id === 'logout') return true;
    return false;
  };

  const getMenuItemClasses = (variant?: 'default' | 'caution' | 'danger' | 'cta'): string => {
    switch (variant) {
      case 'caution':
        return 'v14-menu-item v14-menu-item--caution font-semibold text-amber-600 dark:text-amber-400';
      case 'danger':
        return 'v14-menu-item v14-menu-item--danger';
      case 'cta':
        return 'v14-menu-item text-brand-600 dark:text-brand-400';
      default:
        return 'v14-menu-item';
    }
  };

  const getIconClasses = (
    variant?: 'default' | 'caution' | 'danger' | 'cta',
    itemId?: string
  ): string => {
    const baseClasses = 'size-4 shrink-0 transition-colors';
    if (itemId === 'colonel') return `${baseClasses} text-brand-500 dark:text-brand-400`;
    switch (variant) {
      case 'caution':
        return `${baseClasses} text-amber-500 dark:text-amber-400`;
      case 'danger':
        return `${baseClasses} text-red-500 dark:text-red-400`;
      case 'cta':
        return `${baseClasses} text-brand-500 dark:text-brand-400`;
      default:
        return `${baseClasses} opacity-75`;
    }
  };

  const userEmail = computed(() => props.cust?.email || props.email || '');
  const displayEmail = computed(() => userEmail.value || 'User');
  const displayShortName = computed(() => {
    const raw = userEmail.value;
    if (!raw) return 'User';
    const local = raw.split('@')[0] || raw;
    return local.charAt(0).toUpperCase() + local.slice(1);
  });

  const userInitials = computed(() => {
    const email = userEmail.value;
    if (!email) return '?';
    return email.charAt(0).toUpperCase();
  });

  const themeModes = computed<{ value: ThemePreference; label: string; icon: 'sun' | 'moon' | 'monitor' }[]>(() => [
    { value: 'light', label: t('web.COMMON.theme_light'), icon: 'sun' },
    { value: 'dark', label: t('web.COMMON.theme_dark'), icon: 'moon' },
    { value: 'auto', label: t('web.COMMON.theme_auto'), icon: 'monitor' },
  ]);

  const selectTheme = (mode: ThemePreference, event: MouseEvent) => {
    setThemePreference(mode, elementCenter(event.currentTarget as HTMLElement));
  };

  const handleToggleQuickTheme = (event: MouseEvent) => {
    toggleDarkMode(elementCenter(event.currentTarget as HTMLElement));
  };

  const handleReplayIntro = () => {
    closeMenu();
    replayIntro();
  };

  const toggleMenu = () => {
    isOpen.value = !isOpen.value;
  };

  const closeMenu = () => {
    isOpen.value = false;
  };

  const handleClickOutside = (event: MouseEvent) => {
    if (menuRef.value && !menuRef.value.contains(event.target as Node)) {
      closeMenu();
    }
  };

  onMounted(() => {
    document.addEventListener('click', handleClickOutside);
  });

  onUnmounted(() => {
    document.removeEventListener('click', handleClickOutside);
  });
</script>

<template>
  <div ref="menuRef" class="v14-anchor">
    <!-- Dashboard v14 User Pill Trigger -->
    <button
      type="button"
      data-testid="user-menu-trigger"
      :class="['v14-pill v14-user-pill', isOpen ? 'on' : '']"
      :aria-expanded="isOpen"
      aria-haspopup="true"
      :aria-label="t('web.COMMON.user_menu')"
      @click="toggleMenu">
      <div class="relative">
        <div :class="['v14-avatar', awaitingMfa ? 'v14-avatar--warn' : '']">
          {{ userInitials }}
        </div>
        <div
          v-if="awaitingMfa"
          class="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-amber-400 ring-2 ring-white dark:bg-amber-300 dark:ring-gray-900"
          :title="t('web.auth.mfa_required')"
          aria-label="MFA verification required">
        </div>
      </div>

      <span class="v14-user-txt">
        <strong :title="userEmail">{{ displayShortName }}</strong>
        <small :title="userEmail">{{ displayEmail }}</small>
      </span>

      <OIcon
        collection="heroicons"
        :name="isOpen ? 'chevron-up-solid' : 'chevron-down-solid'"
        class="v14-user-chev size-4"
        aria-hidden="true" />
    </button>

    <!-- Dashboard v14 Popover Menu -->
    <div
      v-if="isOpen"
      data-testid="user-menu-dropdown"
      class="v14-pop w-72"
      role="menu"
      :aria-label="t('web.COMMON.user_menu')">
      <!-- User Info Card -->
      <div
        class="mb-1.5 flex items-start gap-3 border-b px-2.5 pb-3 pt-2"
        style="border-color: var(--line)">
        <div :class="['v14-avatar shrink-0', awaitingMfa ? 'v14-avatar--warn' : '']">
          {{ userInitials }}
        </div>
        <div class="min-w-0 flex-1">
          <p
            class="truncate text-sm font-semibold"
            style="color: var(--ink)"
            :title="cust?.email || userEmail">
            {{ cust?.email || displayEmail }}
          </p>

          <div
            v-if="showDomainContext || identityChip !== 'hidden'"
            class="mt-1 flex flex-wrap items-center gap-1.5">
            <div
              v-if="showDomainContext"
              class="group/domain flex min-w-0 items-center gap-1">
              <p class="truncate text-xs" style="color: var(--muted)">
                {{ currentContext.displayName }}
              </p>
              <button
                type="button"
                :title="copiedField === 'domain' ? t('web.COMMON.copied') : t('web.COMMON.copy')"
                :aria-label="t('web.COMMON.copy')"
                class="shrink-0 rounded p-0.5 transition-opacity sm:opacity-0 sm:group-hover/domain:opacity-100 sm:focus:opacity-100"
                style="color: var(--muted)"
                @click.stop="copyToClipboard(currentContext.displayName, 'domain')">
                <OIcon
                  collection="mdi"
                  :name="copiedField === 'domain' ? 'check' : 'clipboard-text-outline'"
                  class="size-3"
                  aria-hidden="true" />
              </button>
            </div>

            <span
              v-if="identityChip === 'role'"
              data-testid="user-menu-role-badge"
              :class="[
                'v14-pill-tag text-[10px] uppercase tracking-wider',
                userRole === 'owner' ? 'accent' : '',
              ]">
              {{ t(`web.organizations.members.roles.${userRole}`) }}
            </span>

            <router-link
              v-else-if="identityChip === 'free'"
              to="/billing"
              data-testid="user-menu-plan-chip"
              :title="t('web.navigation.billing')"
              class="v14-pill-tag text-[10px] uppercase tracking-wider"
              @click="closeMenu">
              {{ t('web.billing.plans.free_plan') }}
            </router-link>
          </div>

          <div
            v-if="awaitingMfa"
            data-testid="user-menu-mfa-badge"
            class="mt-1.5 rounded-lg px-2 py-1 text-xs font-medium"
            style="background: var(--amber-bg); color: var(--amber)">
            {{ t('web.auth.mfa_verification_required') }}
          </div>
        </div>
      </div>

      <!-- Theme Selector: Claro / Oscuro / El del PC -->
      <div
        v-if="!awaitingMfa"
        class="mb-1.5 border-b px-2 pb-2.5 pt-1"
        style="border-color: var(--line)">
        <div class="mb-1.5 flex items-center justify-between px-1">
          <span class="text-[11px] font-semibold uppercase tracking-wider" style="color: var(--muted)">
            {{ t('web.COMMON.theme') }}
          </span>
        </div>
        <div
          class="grid grid-cols-3 gap-1 rounded-full p-1"
          style="background: var(--soft)"
          role="radiogroup"
          :aria-label="t('web.COMMON.theme')"
          data-testid="user-menu-theme-selector">
          <button
            v-for="mode in themeModes"
            :key="mode.value"
            type="button"
            role="radio"
            :aria-checked="themePreference === mode.value"
            :data-testid="`user-menu-theme-${mode.value}`"
            :class="[
              'flex h-7 items-center justify-center gap-1 rounded-full px-2 text-xs font-medium transition-all',
            ]"
            :style="
              themePreference === mode.value
                ? { background: 'var(--solid)', color: 'var(--on-solid)' }
                : { color: 'var(--muted)' }
            "
            @click.stop="selectTheme(mode.value, $event)">
            <V14Icon :name="mode.icon" :size="13" />
            <span class="truncate">{{ mode.label }}</span>
          </button>
        </div>

        <!-- Motion Options: Reduce Motion & Replay Intro -->
        <div class="mt-2 flex flex-col gap-0.5">
          <button
            type="button"
            role="switch"
            :aria-checked="reduceMotion"
            data-testid="user-menu-reduce-motion"
            class="v14-menu-item justify-between"
            @click.stop="toggleReduceMotion">
            <span class="flex items-center gap-2.5">
              <V14Icon name="sparkle" :size="16" class="opacity-75" />
              <span>{{ t('web.v14.reduce_motion') }}</span>
            </span>
            <span :class="['v14-toggle scale-90', reduceMotion ? 'on' : '']" aria-hidden="true">
              <i />
            </span>
          </button>

          <button
            type="button"
            role="menuitem"
            data-testid="user-menu-replay-intro"
            class="v14-menu-item"
            @click="handleReplayIntro">
            <V14Icon name="replay" :size="16" class="opacity-75" />
            <span>{{ t('web.v14.replay_intro') }}</span>
          </button>
        </div>
      </div>

      <!-- Navigation & Account Items -->
      <nav class="flex flex-col gap-0.5" role="navigation">
        <template v-for="(item, index) in visibleMenuItems" :key="item.id">
          <div
            v-if="shouldShowDividerBefore(item, index)"
            class="my-1 border-t"
            style="border-color: var(--line)"></div>

          <router-link
            v-if="item.to"
            :to="item.to"
            :class="getMenuItemClasses(item.variant)"
            :data-testid="item.id === 'dashboard' ? 'header-dashboard-link' : undefined"
            role="menuitem"
            @click="closeMenu">
            <FancyIcon v-if="item.id === 'upgrade'" />
            <OIcon
              v-else
              :collection="item.icon.collection"
              :name="item.icon.name"
              :class="getIconClasses(item.variant, item.id)"
              aria-hidden="true" />
            <span>{{ item.label }}</span>
          </router-link>

          <a
            v-else-if="item.href"
            :href="item.href"
            target="_blank"
            rel="noopener noreferrer"
            :class="getMenuItemClasses(item.variant)"
            role="menuitem"
            @click="closeMenu">
            <OIcon
              :collection="item.icon.collection"
              :name="item.icon.name"
              :class="getIconClasses(item.variant, item.id)"
              aria-hidden="true" />
            <span>{{ item.label }}</span>
            <OIcon
              collection="heroicons"
              name="arrow-top-right-on-square"
              class="ml-auto size-3.5 opacity-60"
              aria-hidden="true" />
          </a>

          <!-- Logout row with quick theme toggle button (preserves user-menu-theme-toggle testid) -->
          <div
            v-else-if="item.id === 'logout'"
            class="flex items-center justify-between gap-2 px-1 py-0.5">
            <button
              type="button"
              data-testid="user-menu-logout"
              class="v14-menu-item v14-menu-item--danger flex-1"
              role="menuitem"
              @click="item.onClick">
              <OIcon
                :collection="item.icon.collection"
                :name="item.icon.name"
                class="size-4 text-red-500 dark:text-red-400"
                aria-hidden="true" />
              <span>{{ item.label }}</span>
            </button>

            <button
              type="button"
              data-testid="user-menu-theme-toggle"
              :aria-label="t('web.layout.toggle_dark_mode')"
              :aria-pressed="isDarkMode"
              :title="
                isDarkMode
                  ? t('web.layout.switch_to_blank_mode', ['light'])
                  : t('web.layout.switch_to_blank_mode', ['dark'])
              "
              class="grid size-8 shrink-0 place-items-center rounded-full transition-colors"
              style="background: var(--soft); color: var(--ink-2)"
              @click.stop="handleToggleQuickTheme">
              <OIcon
                collection="ph"
                :name="isDarkMode ? 'moon' : 'sun'"
                class="size-4"
                aria-hidden="true" />
            </button>
          </div>

          <button
            v-else-if="item.onClick"
            type="button"
            :data-testid="item.id === 'test-plan' ? 'user-menu-test-plan' : undefined"
            :class="getMenuItemClasses(item.variant)"
            role="menuitem"
            @click="item.onClick">
            <OIcon
              :collection="item.icon.collection"
              :name="item.icon.name"
              :class="getIconClasses(item.variant, item.id)"
              aria-hidden="true" />
            <span>{{ item.label }}</span>
          </button>
        </template>
      </nav>

      <!-- Org Extid Footer -->
      <div
        v-if="!awaitingMfa && orgExtid"
        class="group/extid mt-1.5 flex items-center justify-between gap-2 rounded-xl px-3 py-2"
        style="background: var(--soft)">
        <span class="flex min-w-0 items-center gap-1" :title="t('web.COMMON.org_id_tooltip')">
          <span class="text-[11px]" style="color: var(--muted)">ID:</span>
          <span class="truncate font-mono text-[11px]" style="color: var(--muted)">
            {{ orgExtid }}
          </span>
        </span>
        <button
          type="button"
          :title="copiedField === 'orgExtid' ? t('web.COMMON.copied') : t('web.COMMON.copy')"
          class="shrink-0 rounded p-0.5 transition-opacity sm:opacity-0 sm:group-hover/extid:opacity-100 sm:focus:opacity-100"
          style="color: var(--muted)"
          @click.stop="copyToClipboard(orgExtid, 'orgExtid')">
          <OIcon
            collection="mdi"
            :name="copiedField === 'orgExtid' ? 'check' : 'clipboard-text-outline'"
            class="size-3"
            aria-hidden="true" />
        </button>
      </div>
    </div>

    <PlanPreviewModal :is-open="isPlanPreviewModalOpen" @close="closePlanPreviewModal" />
  </div>
</template>
