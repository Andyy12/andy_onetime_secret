// src/shared/composables/useCommandPalette.ts

import { ref } from 'vue';

const isPaletteOpen = ref(false);
let listenerBound = false;

function handleGlobalKeydown(event: KeyboardEvent) {
  if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
    event.preventDefault();
    isPaletteOpen.value = !isPaletteOpen.value;
  }
}

export function useCommandPalette() {
  const bindGlobalShortcut = () => {
    if (listenerBound || typeof window === 'undefined') return;
    window.addEventListener('keydown', handleGlobalKeydown);
    listenerBound = true;
  };

  const openPalette = () => {
    isPaletteOpen.value = true;
  };

  const closePalette = () => {
    isPaletteOpen.value = false;
  };

  const togglePalette = () => {
    isPaletteOpen.value = !isPaletteOpen.value;
  };

  return {
    isPaletteOpen,
    openPalette,
    closePalette,
    togglePalette,
    bindGlobalShortcut,
  };
}
