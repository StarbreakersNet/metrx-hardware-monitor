<script setup lang="ts">
import TextLink from "@/components/TextLink.vue";
import { useSite } from "@/composables/useSite";
import { REPOSITORY_URL } from "@/utils/links";

const { text } = useSite();
const { title, proof, link, windows, macos } = text.trust;
</script>

<template>
  <section class="trust-section">
    <h2 class="trust-title">{{ title }}</h2>
    <div class="trust-columns">
      <p>{{ text.trust.text }}</p>
      <p>
        {{ proof }}
        <text-link :href="REPOSITORY_URL">{{ link }}</text-link>
      </p>
      <div v-for="system in [windows, macos]" :key="system.title">
        <h3 class="trust-system">{{ system.title }}</h3>
        <ol class="trust-steps">
          <li v-for="step in system.steps" :key="step">{{ step }}</li>
        </ol>
      </div>
    </div>
  </section>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/variables";

.trust-section {
  @include mixins.page;

  padding-top: clamp(60px, 10vh, 110px);
}

.trust-title {
  max-width: 22em;
  font-size: clamp(28px, 3vw, 42px);
}

.trust-columns {
  @include mixins.columns;

  gap: 30px clamp(30px, 6vw, 90px);
  margin-top: 26px;
}

.trust-system {
  font-size: 21px;
}

.trust-steps {
  margin-top: 8px;
  padding-left: 22px;
  list-style: decimal;
}
</style>
