<script setup>
import SFlex from "@/components/c/sFlex.vue";
import SH1 from "@/components/c/sH1.vue";
import SText from "@/components/c/sText.vue";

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
        <s-h1 class="mx-title">{{ props.title }}</s-h1>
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
</style>
