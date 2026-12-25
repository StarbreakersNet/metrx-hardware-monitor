<script setup lang="ts">
import TrayDesk from "@/components/TrayDesk.vue";
import { useSite } from "@/composables/useSite";

const { text } = useSite();
const { facts } = text.tray;
</script>

<template>
  <section class="tray-section">
    <div class="tray-page">
      <div>
        <h2>{{ text.tray.title }}</h2>
        <p class="tray-text">{{ text.tray.text }}</p>
        <ul class="tray-facts">
          <li class="tray-fact">
            <svg class="tray-fact-drawing" viewBox="0 0 64 64" aria-hidden="true">
              <rect x="3" y="5" width="26" height="24" rx="7" />
              <rect x="35" y="5" width="26" height="24" rx="7" />
              <rect x="3" y="35" width="26" height="24" rx="7" />
              <rect
                x="36.5"
                y="36.5"
                width="23"
                height="21"
                rx="6"
                fill="none"
                stroke="currentColor"
                stroke-width="3"
                stroke-dasharray="4 5" />
            </svg>
            <h3>{{ facts.measured.title }}</h3>
            <p class="tray-fact-text">{{ facts.measured.text }}</p>
          </li>
          <li class="tray-fact">
            <svg class="tray-fact-drawing" viewBox="0 0 64 64" aria-hidden="true">
              <path
                d="M32 6v30M19 25l13 13 13-13"
                fill="none"
                stroke="currentColor"
                stroke-width="7"
                stroke-linecap="round"
                stroke-linejoin="round" />
              <rect x="5" y="48" width="54" height="11" rx="4.5" />
            </svg>
            <h3>{{ facts.updated.title }}</h3>
            <p class="tray-fact-text">{{ facts.updated.text }}</p>
          </li>
          <li class="tray-fact">
            <svg class="tray-fact-drawing" viewBox="0 0 64 64" aria-hidden="true">
              <path
                fill-rule="evenodd"
                d="M15 9h34a12 12 0 0 1 12 12v22a12 12 0 0 1-12 12H15A12 12 0 0 1 3 43V21A12 12 0 0 1 15 9zM19.5 28.5a3.5 3.5 0 0 0 0 7h6a3.5 3.5 0 0 0 0-7zM38.5 28.5a3.5 3.5 0 0 0 0 7h6a3.5 3.5 0 0 0 0-7z" />
            </svg>
            <h3>{{ facts.unavailable.title }}</h3>
            <p class="tray-fact-text">{{ facts.unavailable.text }}</p>
          </li>
        </ul>
      </div>
      <tray-desk />
    </div>
  </section>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/variables";

.tray-section {
  @include mixins.section;

  background: variables.$aqua;
}

.tray-page {
  @include mixins.page;
  @include mixins.columns;

  gap: 48px clamp(30px, 6vw, 96px);
  align-items: center;
}

.tray-text {
  margin-top: 20px;
  color: variables.$aqua-soft;
}

.tray-facts {
  display: grid;
  gap: 26px;
  margin-top: 44px;
}

.tray-fact {
  display: grid;
  grid-template-columns: 64px 1fr;
  column-gap: 20px;
}

.tray-fact-drawing {
  grid-row: 1 / 3;
  width: 64px;
  height: 64px;
  color: variables.$deep;
  fill: currentcolor;
}

.tray-section .tray-fact-text {
  margin-top: 4px;
  color: variables.$aqua-soft;
  font-size: 17px;

  @media (max-width: variables.$narrow) {
    font-size: 16px;
  }
}
</style>
