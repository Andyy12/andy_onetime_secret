<!-- src/apps/secret/components/form/SecretContentInputArea.vue -->

<script setup lang="ts">
  import { useI18n } from 'vue-i18n';
  import { useCharCounter } from '@/shared/composables/useCharCounter';
  import { useTextarea } from '@/shared/composables/useTextarea';
  import { Menu, MenuButton, MenuItem, MenuItems } from '@headlessui/vue';
  import { computed, nextTick, watch } from 'vue';

  import { SECRET_TEMPLATES, buildTemplate, insertTemplate, type SecretTemplate } from './secretTemplates';

const { t } = useI18n();

  const props = withDefaults(
    defineProps<{
      maxLength?: number;
      initialContent?: string;
      cornerClass?: string;
      disabled?: boolean;
      minHeight?: number;
      maxHeight?: number;
    }>(),
    {
      maxLength: 10000,
      disabled: false,
      initialContent: '',
      cornerClass: '',
      minHeight: 200,
      maxHeight: 400,
    }
  );

  const emit = defineEmits(['update:content']);

  const { content, charCount, textareaRef, checkContentLength, clearTextarea } = useTextarea({
    maxLength: props.maxLength || 10000,
    initialContent: props.initialContent,
    maxHeight: props.maxHeight,
    onContentChange: (newContent) => emit('update:content', newContent),
  });

  const { isHovering, formatNumber } = useCharCounter();

  // Computed properties
  const showCounter = computed(() => isHovering.value || charCount.value > props.maxLength! / 2);

  const formattedCharCount = computed(() => formatNumber(charCount.value));

  const formattedMaxLength = computed(() => formatNumber(props.maxLength!));

  const statusColor = computed(() => {
    const percentage = charCount.value / props.maxLength!;
    if (percentage < 0.8) return 'bg-emerald-400 dark:bg-emerald-500';
    if (percentage < 0.95) return 'bg-amber-400 dark:bg-amber-500';
    return 'bg-red-400 dark:bg-red-500';
  });

  // Watch for changes to emit updates
  watch(content, (newContent) => {
    emit('update:content', newContent);
  });

  // Insert a template (appending when the user already typed something) and
  // put the caret where the first value goes.
  const applyTemplate = async (template: SecretTemplate) => {
    const { text, caret } = insertTemplate(
      content.value,
      buildTemplate(template, (key) => t(key)),
      props.maxLength
    );
    content.value = text;

    await nextTick();
    const el = textareaRef.value;
    if (el) {
      el.focus();
      el.setSelectionRange(caret, caret);
    }
  };

  defineExpose({ clearTextarea });
</script>

<template>
  <div class="relative">
    <!-- Quick templates: one compact menu instead of a row of chips, so the
         list can grow without pushing the textarea down on mobile. -->
    <div class="mb-2.5 flex justify-end">
      <Menu
        as="div"
        class="relative inline-block text-left">
        <MenuButton
          :disabled="disabled"
          class="v14-btn v14-btn--sm"
          data-testid="template-menu-button">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="1.8"
            class="size-3.5"
            aria-hidden="true">
            <rect x="8" y="4" width="8" height="4" rx="1" />
            <path d="M16 6h2a2 2 0 0 1 2 2v11a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h2" />
          </svg>
          <span>{{ t('web.templates.label') }}</span>
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 20 20"
            fill="currentColor"
            class="size-3.5 opacity-60"
            aria-hidden="true">
            <path
              fill-rule="evenodd"
              d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
              clip-rule="evenodd" />
          </svg>
        </MenuButton>

        <transition
          enter-active-class="transition ease-out duration-150"
          enter-from-class="transform opacity-0 scale-95"
          enter-to-class="transform opacity-100 scale-100"
          leave-active-class="transition ease-in duration-100"
          leave-from-class="transform opacity-100 scale-100"
          leave-to-class="transform opacity-0 scale-95">
          <MenuItems
            class="v14-pop right-0 z-50 mt-2 w-60 focus:outline-none">
            <MenuItem
              v-for="template in SECRET_TEMPLATES"
              :key="template.id"
              v-slot="{ active }">
              <button
                type="button"
                :class="['v14-menu-item', active ? 'bg-black/5 dark:bg-white/5' : '']"
                :data-testid="`template-${template.id}`"
                @click="applyTemplate(template)">
                <span>{{ t(`web.templates.${template.id}`) }}</span>
              </button>
            </MenuItem>
          </MenuItems>
        </transition>
      </Menu>
    </div>

    <textarea
      ref="textareaRef"
      v-model="content"
      :disabled="disabled"
      @input="checkContentLength"
      :maxlength="maxLength"
      :style="{ minHeight: minHeight + 'px', maxHeight: maxHeight + 'px', background: 'var(--soft)', borderColor: 'var(--line-2)', color: 'var(--ink)' }"
      class="block w-full resize-none rounded-[16px] border p-4 font-mono text-sm leading-relaxed transition-all duration-200 placeholder:opacity-60 focus:outline-none disabled:opacity-50 sm:p-5 sm:text-base"
      :placeholder="t('web.COMMON.secret_placeholder')"
      :aria-label="t('web.secrets.enter_the_secret_content_here')"
      data-testid="secret-content-input">
    </textarea>

    <div
      v-if="showCounter"
      class="pointer-events-none absolute bottom-3.5 right-3.5 flex select-none items-center gap-2 rounded-full px-3 py-1 text-xs font-medium"
      style="background: var(--card); border: 1px solid var(--line); color: var(--ink-2)">
      <span
        :class="[statusColor, 'size-2 rounded-full']"
        aria-hidden="true"></span>
      <span class="tabular-nums">
        {{ formattedCharCount }} / {{ formattedMaxLength }}
      </span>
    </div>
  </div>
</template>
