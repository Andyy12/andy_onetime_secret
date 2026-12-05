<!-- src/shared/components/forms/SecretTitleInput.vue -->

<script setup lang="ts">
  import { RECEIPT_TITLE_MAX_LENGTH } from '@/shared/composables/useReceiptTitle';
  import { useId } from 'vue';
  import { useI18n } from 'vue-i18n';

  /*
    Optional title for a secret, shown only to its creator in their history.
    Stored as the receipt memo (see useReceiptTitle); the recipient never sees
    it. Used by both SecretForm and WorkspaceSecretForm.
  */

  withDefaults(
    defineProps<{
      cornerClass?: string;
      disabled?: boolean;
    }>(),
    {
      cornerClass: 'rounded-lg',
      disabled: false,
    }
  );

  const title = defineModel<string>({ default: '' });

  const { t } = useI18n();

  const inputId = `secret-title-${useId()}`;
  const helpId = `${inputId}-help`;
</script>

<template>
  <div>
    <label
      :for="inputId"
      class="mb-1.5 block text-xs font-medium"
      style="color: var(--ink-2)">
      {{ t('web.secrets.title_label') }}
    </label>
    <input
      :id="inputId"
      v-model="title"
      type="text"
      name="title"
      autocomplete="off"
      :maxlength="RECEIPT_TITLE_MAX_LENGTH"
      :disabled="disabled"
      :placeholder="t('web.secrets.title_placeholder')"
      :aria-describedby="helpId"
      style="background: var(--soft); border-color: var(--line-2); color: var(--ink)"
      class="w-full rounded-[14px] border px-4 py-2.5 text-sm transition-colors duration-200 placeholder:opacity-60 focus:outline-none disabled:cursor-not-allowed disabled:opacity-50"
      data-testid="secret-title-input" />
    <p
      :id="helpId"
      class="mt-1 text-xs"
      style="color: var(--muted)">
      {{ t('web.secrets.title_help') }}
    </p>
  </div>
</template>
