<script setup>
import SSkeleton from "@/components/c/sSkeleton.vue";

/** Le contenu garde sa place sous le skeleton, qui a donc toujours exactement sa taille */
const props = defineProps({
  show: {
    type: Boolean,
    default: false,
  },
  loading: {
    type: Boolean,
    default: false,
  },
  sharp: {
    type: Boolean,
    default: false,
  },
});
</script>

<template>
  <div :class="{ 'is-covered': props.show }" class="app-skeleton">
    <div class="skeleton-content">
      <slot name="default" />
    </div>
    <transition name="fade-skeleton">
      <s-skeleton
        v-if="props.show"
        :animated="props.loading"
        :sharp="props.sharp"
        class="skeleton-cover" />
    </transition>
  </div>
</template>

<style lang="sass" scoped>
.app-skeleton
  position: relative

.skeleton-content
  transition: opacity .15s ease-in-out, visibility .15s

  .is-covered > &
    opacity: 0
    visibility: hidden

.skeleton-cover
  position: absolute
  inset: 0
  height: 100%
</style>
