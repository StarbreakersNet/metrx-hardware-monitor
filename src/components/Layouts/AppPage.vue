<script setup>
import SFlex from "@/components/c/sFlex.vue";

const props = defineProps({
  /**
   * La page prend juste la hauteur visible : une barre fixe (`.page-bar`), puis une zone qui
   * défile (`.page-scroll`)
   */
  filled: {
    type: Boolean,
    default: false,
  },
});
</script>

<template>
  <s-flex
    :class="{ 'is-filled': props.filled }"
    :size="props.filled ? 0 : 'large'"
    :wrap="!props.filled"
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
</style>
