<script setup lang="ts">
const { title, text } = defineProps<{ title: string; text: string }>();
</script>

<template>
  <div class="section-heading">
    <h2>{{ title }}</h2>
    <p class="section-heading-text">{{ text }}</p>
  </div>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/variables";

.section-heading {
  @include mixins.columns(7fr, 5fr);

  gap: 20px clamp(28px, 6vw, 96px);
  align-items: end;
  margin-bottom: clamp(30px, 5vh, 54px);
}

.section-heading-text {
  font-size: 20px;

  @media (max-width: variables.$narrow) {
    font-size: 18px;
  }
}
</style>
