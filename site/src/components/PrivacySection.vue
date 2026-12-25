<script setup lang="ts">
import { ref } from "vue";
import ActionButton from "@/components/ActionButton.vue";
import LoopingWires from "@/components/LoopingWires.vue";
import PlaybackToggle from "@/components/PlaybackToggle.vue";
import { useSite } from "@/composables/useSite";

const { text } = useSite();
const isCut = ref(false);
</script>

<template>
  <section class="privacy-section">
    <div class="privacy-page">
      <looping-wires class="privacy-drawing" :is-cut="isCut" :label="text.privacy.drawing" />
      <div>
        <h2>{{ text.privacy.title }}</h2>
        <p class="privacy-text">{{ text.privacy.text }}</p>
        <div class="privacy-tools">
          <action-button
            tone="ink"
            :labels="[text.privacy.cut, text.privacy.restore]"
            :current="Number(isCut)"
            @click="isCut = !isCut" />
          <playback-toggle />
        </div>
        <p class="privacy-text privacy-text--state" aria-live="polite">
          {{ isCut ? text.privacy.isolated : text.privacy.connected }}
        </p>
      </div>
    </div>
  </section>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/variables";

.privacy-section {
  @include mixins.section;

  background: variables.$bright;
  color: variables.$deep;
}

.privacy-page {
  @include mixins.page;
  @include mixins.columns(7fr, 5fr);

  gap: 30px clamp(30px, 5vw, 80px);
  align-items: center;
}

.privacy-text {
  margin: 20px 0 26px;
}

.privacy-text--state {
  min-height: 1.6em;
  font-weight: 600;
}

.privacy-tools {
  @include mixins.controls;
}

@media (max-width: variables.$narrow) {
  .privacy-drawing {
    order: 1;
  }
}
</style>
