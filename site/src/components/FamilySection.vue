<script setup lang="ts">
import baskulIconUrl from "@/assets/baskul.svg";
import miroarIconUrl from "@/assets/miroar.svg";
import SectionHeading from "@/components/SectionHeading.vue";
import { useSite } from "@/composables/useSite";
import { BASKUL_URL, MIROAR_URL } from "@/utils/links";

const { text } = useSite();

const apps = [
  { id: "miroar", name: "Miroar", url: MIROAR_URL, iconUrl: miroarIconUrl, ...text.family.miroar },
  { id: "baskul", name: "Baskul", url: BASKUL_URL, iconUrl: baskulIconUrl, ...text.family.baskul },
];
</script>

<template>
  <section class="family-section">
    <div class="family-page">
      <section-heading :title="text.family.title" :text="text.family.text" />
      <div class="family-apps">
        <a
          v-for="app in apps"
          :key="app.id"
          class="family-app"
          :class="`family-app--${app.id}`"
          :href="app.url">
          <img class="family-app-icon" :src="app.iconUrl" alt="" width="92" height="92" />
          <strong class="family-app-name">{{ app.name }}</strong>
          <span class="family-app-text">{{ app.text }}</span>
          <span class="family-app-link">{{ app.link }}</span>
        </a>
      </div>
    </div>
  </section>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/variables";

.family-section {
  @include mixins.section;
}

.family-page {
  @include mixins.page;
}

.family-apps {
  @include mixins.columns;

  gap: 18px;
}

.family-app {
  display: grid;
  gap: 8px;
  justify-items: start;
  padding: clamp(26px, 3.4vw, 50px);
  border-radius: 30px;
  color: #fff;
  text-decoration: none;

  @media (max-width: variables.$narrow) {
    border-radius: 24px;
  }
}

.family-app--miroar {
  background: #4a1046;
}

.family-app--baskul {
  background: #5b36e8;
}

.family-app-icon {
  margin-bottom: 18px;
  transition: transform 0.5s variables.$lid;

  @media (max-width: variables.$narrow) {
    width: 72px;
    height: 72px;
  }
}

.family-app-name {
  font: 700 clamp(32px, 3.6vw, 52px) / 1 variables.$title-font;
  letter-spacing: -0.03em;
}

.family-app-text {
  max-width: 22em;
  font-size: 19px;
}

.family-app-link {
  margin-top: 16px;
  padding-bottom: 3px;
  background: linear-gradient(currentcolor, currentcolor) 50% 100% / 100% 2px no-repeat;
  font-weight: 600;
}

@media (hover: hover) {
  .family-app:hover {
    .family-app-icon {
      transform: translateY(-6px) scale(1.05);
    }

    .family-app-link {
      animation: family-underline 0.5s variables.$lid;
    }
  }
}

@keyframes family-underline {
  from {
    background-size: 0 2px;
  }
}
</style>
