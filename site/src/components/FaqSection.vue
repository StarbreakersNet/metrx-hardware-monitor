<script setup lang="ts">
import { useSite } from "@/composables/useSite";

const { text } = useSite();
</script>

<template>
  <section class="faq-section">
    <h2 class="faq-title">{{ text.faq.title }}</h2>
    <dl class="faq-list">
      <div v-for="item in text.faq.items" :key="item.question">
        <dt class="faq-question">{{ item.question }}</dt>
        <dd class="faq-answer">{{ item.answer }}</dd>
      </div>
    </dl>
  </section>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/variables";

.faq-section {
  @include mixins.page;
  @include mixins.columns(5fr, 8fr);

  gap: 34px clamp(30px, 6vw, 90px);
  padding-block: clamp(80px, 13vh, 140px) clamp(60px, 10vh, 110px);
}

.faq-title {
  font-size: clamp(34px, 4.2vw, 62px);
}

.faq-list {
  display: grid;
  gap: 28px;
}

.faq-question {
  font: 700 24px/1.2 variables.$title-font;
  letter-spacing: -0.02em;
}

.faq-answer {
  max-width: 38em;
  margin-top: 7px;
  color: variables.$soft;
}
</style>
