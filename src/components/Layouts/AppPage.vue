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
  <section class="page">
    <header class="page-header">
      <div class="page-intro">
        <h1 class="mx-title">
          <transition mode="out-in" name="fade-title">
            <span :key="titleKey">{{ props.title }}</span>
          </transition>
        </h1>
        <p v-if="props.description || $slots.description">
          <slot name="description">{{ props.description }}</slot>
        </p>
      </div>
      <div v-if="$slots.actions" class="page-actions"><slot name="actions" /></div>
    </header>
    <slot />
  </section>
</template>

<style lang="sass" scoped>
.page
  display: flex
  flex-direction: column
  gap: 16px
  padding-top: 4px

.page-header
  display: flex
  flex-wrap: wrap
  align-items: center
  justify-content: space-between
  gap: 12px 24px

.page-intro
  flex: 1 1 260px
  min-width: 0

  p
    max-width: 84ch
    margin: 4px 0 0
    color: var(--mx-muted)
    text-wrap: pretty

.page-actions
  display: flex
  flex-wrap: wrap
  gap: 8px

.fade-title-enter-active,
.fade-title-leave-active
  transition: opacity .18s

.fade-title-enter-from,
.fade-title-leave-to
  opacity: 0
</style>
