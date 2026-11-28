<!-- src/shared/components/forms/SshKeyGeneratorConfig.vue -->

<script setup lang="ts">
  import { computed, ref, watch } from 'vue';
  import { useI18n } from 'vue-i18n';
  import { useClipboard } from '@/shared/composables/useClipboard';
  import {
    SSH_COMMENT_MAX_LENGTH,
    loadSshGeneratorPrefs,
    saveSshGeneratorPrefs,
    useSshKeyGenerator,
    type SshKeyType,
  } from '@/shared/composables/useSshKeyGenerator';

  interface Props {
    cornerClass?: string;
  }

  withDefaults(defineProps<Props>(), {
    cornerClass: 'rounded-lg',
  });

  const emit = defineEmits<{
    /** Text for the secret: private key, plus the public key when chosen. */
    (e: 'update:content', value: string): void;
  }>();

  const { t } = useI18n();

  const {
    keyType,
    comment,
    includePublicKey,
    ed25519Supported,
    isGenerating,
    hasError,
    keyPair,
    secretContent,
    generate,
  } = useSshKeyGenerator(loadSshGeneratorPrefs() ?? {});

  const { isCopied, copyToClipboard } = useClipboard();

  const typeOptions = computed<{ value: SshKeyType; label: string; hint: string; disabled: boolean }[]>(
    () => [
      {
        value: 'ed25519',
        label: 'Ed25519',
        hint: t('web.sshgen.type_ed25519_hint'),
        disabled: !ed25519Supported.value,
      },
      { value: 'rsa-4096', label: 'RSA 4096', hint: t('web.sshgen.type_rsa_hint'), disabled: false },
      { value: 'rsa-3072', label: 'RSA 3072', hint: t('web.sshgen.type_rsa_hint'), disabled: false },
    ]
  );

  // First lines of the private key: enough to recognise it, not to read it.
  const privatePreview = computed(() => {
    const lines = keyPair.value?.privateKey.split('\n') ?? [];
    return lines.length > 3 ? [lines[0], `${lines[1].slice(0, 24)}…`, lines.at(-2)].join('\n') : '';
  });

  const isRotating = ref(false);
  const handleRegenerate = () => {
    isRotating.value = true;
    void generate();
    setTimeout(() => {
      isRotating.value = false;
    }, 400);
  };

  const handleCopyPublic = async () => {
    if (keyPair.value) await copyToClipboard(keyPair.value.publicKey);
  };

  watch(secretContent, (value) => emit('update:content', value), { immediate: true });

  watch([keyType, comment, includePublicKey], () => {
    saveSshGeneratorPrefs({
      keyType: keyType.value,
      comment: comment.value,
      includePublicKey: includePublicKey.value,
    });
  });
</script>

<template>
  <div
    class="space-y-5 rounded-lg border border-brand-200/60 bg-white/90 p-5 shadow-sm
      backdrop-blur-sm dark:border-brand-700/50 dark:bg-slate-900/90"
    :class="[cornerClass]"
    data-testid="ssh-key-generator">
    <!-- Header -->
    <div class="flex items-center justify-between gap-3">
      <div class="flex items-center gap-2">
        <span
          class="flex size-7 items-center justify-center rounded-full bg-brand-50 text-brand-600
            dark:bg-brand-900/40 dark:text-brand-400">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
            class="size-4"
            aria-hidden="true">
            <polyline points="4 17 10 11 4 5" />
            <line
              x1="12"
              y1="19"
              x2="20"
              y2="19" />
          </svg>
        </span>
        <h4 class="font-brand text-sm font-semibold text-gray-900 dark:text-white">
          {{ t('web.sshgen.title') }}
        </h4>
      </div>
      <button
        type="button"
        :disabled="isGenerating"
        :title="t('web.sshgen.regenerate')"
        :aria-label="t('web.sshgen.regenerate')"
        class="flex size-9 items-center justify-center rounded-md border border-gray-200
          bg-white text-gray-600 shadow-sm transition-all hover:bg-gray-100 hover:text-gray-900
          focus:outline-none focus:ring-2 focus:ring-brand-500 disabled:cursor-wait disabled:opacity-50
          dark:border-gray-700 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600
          dark:hover:text-white"
        data-testid="ssh-regenerate-button"
        @click="handleRegenerate">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-linejoin="round"
          class="size-4.5 transition-transform duration-300"
          :class="{ 'rotate-180': isRotating, 'animate-spin': isGenerating }"
          aria-hidden="true">
          <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67" />
        </svg>
      </button>
    </div>

    <!-- Key type -->
    <fieldset class="space-y-2">
      <legend class="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400">
        {{ t('web.sshgen.type') }}
      </legend>
      <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        <label
          v-for="option in typeOptions"
          :key="option.value"
          class="flex cursor-pointer flex-col rounded-md border border-gray-200 p-2.5 text-sm
            transition-colors hover:bg-gray-50 dark:border-gray-700 dark:hover:bg-gray-800/60"
          :class="{
            'border-brand-500/50 bg-brand-50/30 dark:border-brand-500/40 dark:bg-brand-900/10':
              keyType === option.value,
            'cursor-not-allowed opacity-50': option.disabled,
          }">
          <span class="flex items-center gap-2 font-medium text-gray-800 dark:text-gray-200">
            <input
              v-model="keyType"
              type="radio"
              name="ssh-key-type"
              :value="option.value"
              :disabled="option.disabled || isGenerating"
              class="size-4 border-gray-300 text-brand-600 focus:ring-brand-500
                dark:border-gray-600 dark:bg-gray-700"
              :data-testid="`ssh-type-${option.value}`" />
            {{ option.label }}
          </span>
          <span class="mt-1 text-xs text-gray-500 dark:text-gray-400">{{ option.hint }}</span>
        </label>
      </div>
      <p
        v-if="!ed25519Supported"
        class="text-xs text-amber-600 dark:text-amber-400"
        data-testid="ssh-ed25519-unsupported">
        {{ t('web.sshgen.ed25519_unsupported') }}
      </p>
    </fieldset>

    <!-- Comment -->
    <div class="space-y-1.5">
      <label
        for="ssh-key-comment"
        class="text-sm font-medium text-gray-700 dark:text-gray-300">
        {{ t('web.sshgen.comment') }}
      </label>
      <input
        id="ssh-key-comment"
        v-model="comment"
        type="text"
        :maxlength="SSH_COMMENT_MAX_LENGTH"
        autocomplete="off"
        spellcheck="false"
        :placeholder="t('web.sshgen.comment_placeholder')"
        class="w-full rounded-md border border-gray-300 bg-white px-3 py-2 font-mono text-sm
          text-gray-900 focus:border-brand-500 focus:outline-none focus:ring-1 focus:ring-brand-500
          dark:border-gray-600 dark:bg-gray-800 dark:text-white"
        data-testid="ssh-comment-input" />
      <p class="text-xs text-gray-500 dark:text-gray-400">{{ t('web.sshgen.comment_hint') }}</p>
    </div>

    <!-- Result -->
    <div
      v-if="hasError"
      class="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700
        dark:border-red-800/60 dark:bg-red-900/20 dark:text-red-300"
      role="alert"
      data-testid="ssh-generation-error">
      {{ t('web.sshgen.error') }}
    </div>
    <div
      v-else
      class="space-y-3"
      aria-live="polite"
      :aria-busy="isGenerating">
      <p
        v-if="isGenerating"
        class="text-sm text-gray-500 dark:text-gray-400"
        data-testid="ssh-generating">
        {{ t('web.sshgen.generating') }}
      </p>
      <template v-else-if="keyPair">
        <!-- Public key -->
        <div class="space-y-1.5">
          <div class="flex items-center justify-between gap-2">
            <span class="text-sm font-medium text-gray-700 dark:text-gray-300">
              {{ t('web.sshgen.public_key') }}
            </span>
            <button
              type="button"
              class="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium shadow-sm
                transition-all focus:outline-none focus:ring-2 focus:ring-brand-500"
              :class="
                isCopied
                  ? 'bg-emerald-600 text-white dark:bg-emerald-500'
                  : 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-100 dark:border-gray-700 dark:bg-gray-700 dark:text-gray-200 dark:hover:bg-gray-600'
              "
              data-testid="ssh-copy-public-button"
              @click="handleCopyPublic">
              {{ isCopied ? t('web.STATUS.copied') : t('web.sshgen.copy_public') }}
            </button>
          </div>
          <div
            class="max-h-24 select-all overflow-y-auto break-all rounded-lg border border-gray-200
              bg-gray-50/90 px-3 py-2 font-mono text-xs text-gray-900
              dark:border-gray-700 dark:bg-gray-800/80 dark:text-gray-100"
            tabindex="0"
            data-testid="ssh-public-key">
            {{ keyPair.publicKey }}
          </div>
          <p class="text-xs text-gray-500 dark:text-gray-400">
            {{ t('web.sshgen.fingerprint') }}
            <code
              class="break-all rounded bg-gray-100 px-1 py-0.5 font-mono dark:bg-gray-800"
              data-testid="ssh-fingerprint">{{ keyPair.fingerprint }}</code>
          </p>
        </div>

        <!-- Private key preview -->
        <div class="space-y-1.5">
          <span class="text-sm font-medium text-gray-700 dark:text-gray-300">
            {{ t('web.sshgen.private_key') }}
          </span>
          <pre
            class="overflow-hidden rounded-lg border border-gray-200 bg-gray-50/90 px-3 py-2
              font-mono text-xs text-gray-500 dark:border-gray-700 dark:bg-gray-800/80 dark:text-gray-400"
            data-testid="ssh-private-preview">{{ privatePreview }}</pre>
          <p class="text-xs text-gray-500 dark:text-gray-400">{{ t('web.sshgen.private_hint') }}</p>
        </div>
      </template>
    </div>

    <!-- Options -->
    <div class="space-y-2 border-t border-gray-100 pt-3 dark:border-gray-800">
      <label
        class="flex cursor-pointer items-start gap-2.5 rounded-md border border-dashed
          border-gray-200 p-2.5 text-sm text-gray-700 transition-colors hover:bg-gray-50
          dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800/40">
        <input
          v-model="includePublicKey"
          type="checkbox"
          class="mt-0.5 size-4 rounded border-gray-300 text-brand-600 focus:ring-brand-500
            dark:border-gray-600 dark:bg-gray-700"
          data-testid="ssh-include-public" />
        <span>{{ t('web.sshgen.include_public') }}</span>
      </label>
      <p class="text-xs text-gray-500 dark:text-gray-400">{{ t('web.sshgen.passphrase_note') }}</p>
    </div>
  </div>
</template>
