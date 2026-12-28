<script setup>
import SFlex from "@/components/c/sFlex.vue";
import { computed } from "vue";

const props = defineProps({
  /**
   * La page prend juste la hauteur visible : une barre fixe (`.page-bar`), puis une zone qui
   * défile (`.page-scroll`)
   */
  filled: {
    type: Boolean,
    default: false,
  },
  /** Rien ne défile dans la page : tout tient dans la hauteur visible, avec une marge en bas */
  fixed: {
    type: Boolean,
    default: false,
  },
});

const isFilled = computed(() => props.filled || props.fixed);
</script>

<template>
  <s-flex
    :class="{ 'is-filled': isFilled, 'is-fixed': props.fixed }"
    :size="isFilled ? 0 : 'large'"
    :wrap="!isFilled"
    class="app-page"
    vertical>
    <slot />
  </s-flex>
</template>

<style lang="sass" scoped>
.is-filled
  height: 100%

  :deep(.page-scroll)
    flex: 1
    min-height: 0
    // La barre de défilement se place dans la marge de la page
    margin-right: -1em

    .scroll-layout-content
      padding-right: 1em

.is-fixed
  box-sizing: border-box
  padding-bottom: 1em
</style>
