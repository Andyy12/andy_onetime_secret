<!-- src/apps/secret/components/conceal/IncomingCallout.vue -->

<!--
  Homepage entry point to the incoming-secrets form (/incoming).

  Only rendered when the install enables incoming secrets on the canonical
  domain (features.incoming ← INCOMING_ENABLED). Visitors get a link to send
  a secret to the team; signed-in team members also get a "copy request link"
  action to paste into a chat or email when asking a client for credentials.
-->

<script setup lang="ts">
  import { useClipboard } from '@/shared/composables/useClipboard';
  import { useBootstrapStore } from '@/shared/stores/bootstrapStore';
  import { storeToRefs } from 'pinia';
  import { computed } from 'vue';
  import { useI18n } from 'vue-i18n';

  const { t } = useI18n();
  const { features, authenticated } = storeToRefs(useBootstrapStore());
  const { isCopied, copyToClipboard } = useClipboard();

  const isEnabled = computed(() => features.value?.incoming === true);

  const requestUrl = computed(() =>
    typeof window === 'undefined' ? '/incoming' : `${window.location.origin}/incoming`
  );

  const copyRequestLink = () => copyToClipboard(requestUrl.value);
</script>

<template>
  <section
    v-if="isEnabled"
    class="v14-card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between"
    style="--d: 100ms"
    data-testid="incoming-callout">
    <div class="flex items-start gap-3.5">
      <span
        class="grid size-10 shrink-0 place-items-center rounded-full"
        style="background: var(--acento-soft); color: var(--acento)"
        aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          class="size-5"
          fill="none"
          stroke="currentColor"
          stroke-width="1.75"
          stroke-linecap="round"
          stroke-linejoin="round">
          <path d="M3 13h4.5l1.5 3h6l1.5-3H21" />
          <path d="M5.2 5.6 3 13v5a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-5l-2.2-7.4A2 2 0 0 0 16.9 4H7.1a2 2 0 0 0-1.9 1.6Z" />
        </svg>
      </span>
      <div>
        <h2 class="font-brand text-sm font-semibold" style="color: var(--ink)">
          {{ t('web.incoming_callout.title') }}
        </h2>
        <p class="mt-0.5 text-xs leading-relaxed sm:text-sm" style="color: var(--muted)">
          {{ t('web.incoming_callout.body') }}
        </p>
      </div>
    </div>

    <div class="flex shrink-0 flex-wrap gap-2">
      <button
        v-if="authenticated"
        type="button"
        class="v14-btn"
        data-testid="incoming-copy-request-link"
        @click="copyRequestLink">
        {{ isCopied ? t('web.incoming_callout.link_copied') : t('web.incoming_callout.copy_link') }}
      </button>
      <router-link
        to="/incoming"
        class="v14-btn v14-btn--accent"
        data-testid="incoming-callout-link">
        {{ t('web.incoming_callout.send') }}
      </router-link>
    </div>
  </section>
</template>
