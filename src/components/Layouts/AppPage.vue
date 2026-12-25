<script setup>
import SFlex from "@/components/c/sFlex.vue";
import SH1 from "@/components/c/sH1.vue";
import SText from "@/components/c/sText.vue";
import { computed } from "vue";

/** En-tête commun des pages : titre, phrase, actions à droite */
const props = defineProps({
  title: {
    type: String,
    default: "",
  },
  description: {
    type: String,
    default: "",
  },
  /** La page prend juste la hauteur visible : à elle de faire défiler son contenu */
  filled: {
    type: Boolean,
    default: false,
  },
});

// Seul un changement de phrase est animé, pas sa valeur (83 puis 84 °C)
const titleKey = computed(() => props.title.replace(/\d+/g, ""));
</script>

<template>
  <s-flex
    :class="{ 'is-filled': props.filled }"
    :wrap="!props.filled"
    class="app-page"
    size="large"
    vertical>
    <s-flex v-if="props.title" align="center" justify="space-between">
      <s-flex :size="4" class="page-intro" vertical>
        <s-h1 class="mx-title">
          <transition mode="out-in" name="fade-title">
            <span :key="titleKey">{{ props.title }}</span>
          </transition>
        </s-h1>
        <s-text v-if="props.description" depth="3">{{ props.description }}</s-text>
      </s-flex>
      <s-flex v-if="$slots.actions"><slot name="actions" /></s-flex>
    </s-flex>
    <slot />
  </s-flex>
</template>

<style lang="sass" scoped>
.page-intro
  max-width: 40em

.is-filled
  height: 100%

.fade-title-enter-active,
.fade-title-leave-active
  transition: opacity .18s

.fade-title-enter-from,
.fade-title-leave-to
  opacity: 0
</style>
