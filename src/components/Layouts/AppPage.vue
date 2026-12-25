<script setup>
import { computed } from "vue";

/** En-tête commun des pages : titre, phrase, actions à droite */
const props = defineProps({
  title: {
    type: String,
    required: true,
  },
  description: {
    type: String,
    default: "",
  },
});

// Seul un changement de phrase est animé, pas sa valeur (83 puis 84 °C)
const titleKey = computed(() => props.title.replace(/\d+/g, ""));
</script>

<template>
  <n-flex size="large" vertical>
    <n-flex align="center" justify="space-between">
      <n-flex :size="4" class="page-intro" vertical>
        <n-h1 class="mx-title">
          <transition mode="out-in" name="fade-title">
            <span :key="titleKey">{{ props.title }}</span>
          </transition>
        </n-h1>
        <n-text v-if="props.description" depth="3">{{ props.description }}</n-text>
      </n-flex>
      <n-flex v-if="$slots.actions"><slot name="actions" /></n-flex>
    </n-flex>
    <slot />
  </n-flex>
</template>

<style lang="sass" scoped>
.page-intro
  max-width: 40em

.fade-title-enter-active,
.fade-title-leave-active
  transition: opacity .18s

.fade-title-enter-from,
.fade-title-leave-to
  opacity: 0
</style>
