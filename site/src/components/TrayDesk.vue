<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import ChipEye from "@/components/ChipEye.vue";
import WindowBar from "@/components/WindowBar.vue";
import { useAnimation } from "@/composables/useAnimation";
import { useSite } from "@/composables/useSite";
import type { Gaze } from "@/utils/chip";

const NBSP = "\u00a0";
const DEMO_SECONDS = 2.3;

const { text } = useSite();
const deskRef = useTemplateRef("deskRef");

const isMenuOpen = ref(true);
const isWindowOpen = ref(true);
const startsOnLogin = ref(true);
const opensMinimized = ref(true);
const wander = ref(0);
const gaze = computed<Gaze>(() => (isMenuOpen.value ? [-0.7, 1] : [Math.sin(wander.value), 0.2]));

let isTouched = false;
let step = 0;
let untilNextStep = 4;

const showcase = [
  () => (isWindowOpen.value = false),
  () => (isMenuOpen.value = false),
  () => (isMenuOpen.value = true),
  () => (isWindowOpen.value = true),
];

function change(apply: () => void) {
  isTouched = true;
  apply();
}

function quit() {
  isWindowOpen.value = false;
  isMenuOpen.value = false;
}

useAnimation(deskRef, ({ seconds, time }) => {
  wander.value = time * 0.6;
  if (!isTouched && seconds) {
    untilNextStep -= seconds;
    if (untilNextStep < 0) {
      untilNextStep = DEMO_SECONDS;
      showcase[step % showcase.length]();
      step += 1;
    }
  }
});
</script>

<template>
  <div ref="deskRef" class="tray-desk">
    <div class="tray-bar">
      <span class="tray-clock">14:32</span>
      <button
        type="button"
        class="tray-icon"
        aria-controls="tray-menu"
        :aria-expanded="isMenuOpen"
        :aria-label="text.tray.menu"
        @click="change(() => (isMenuOpen = !isMenuOpen))">
        <chip-eye :gaze="gaze" :lid="isMenuOpen ? 0 : 0.4" />
      </button>
      <i v-for="icon in 3" :key="icon" class="tray-other" />
    </div>
    <div id="tray-menu" class="tray-menu" :class="{ 'tray-menu--closed': !isMenuOpen }">
      <button type="button" class="tray-item" @click="change(() => (isWindowOpen = !isWindowOpen))">
        {{ text.tray.open }}
      </button>
      <hr class="tray-separator" />
      <button
        type="button"
        role="switch"
        class="tray-item tray-item--switch"
        :aria-checked="startsOnLogin"
        @click="change(() => (startsOnLogin = !startsOnLogin))">
        {{ text.tray.startOnLogin }}
      </button>
      <button
        type="button"
        role="switch"
        class="tray-item tray-item--switch"
        :aria-checked="opensMinimized"
        @click="change(() => (opensMinimized = !opensMinimized))">
        {{ text.tray.openMinimized }}
      </button>
      <hr class="tray-separator" />
      <button type="button" class="tray-item" @click="change(quit)">{{ text.tray.quit }}</button>
    </div>
    <div class="tray-window" :class="{ 'tray-window--away': !isWindowOpen }" aria-hidden="true">
      <window-bar />
      <div class="tray-tiles">
        <svg class="tray-tile tray-tile--wide" viewBox="0 0 320 112">
          <text x="18" y="40" font-size="28" v-text="`64${NBSP}°C`" />
          <path
            class="tray-tile-area"
            d="M0 88C40 84 60 92 96 82S150 62 190 66 250 92 320 60V112H0z" />
          <path class="tray-tile-line" d="M0 88C40 84 60 92 96 82S150 62 190 66 250 92 320 60" />
        </svg>
        <svg class="tray-tile" viewBox="0 0 150 86">
          <text x="16" y="36" font-size="24" v-text="`96${NBSP}%`" />
          <path class="tray-tile-line" d="M0 62H52C66 62 62 48 78 48H150" />
        </svg>
        <svg class="tray-tile" viewBox="0 0 150 86">
          <text x="16" y="36" font-size="24" v-text="`58${NBSP}%`" />
          <path class="tray-tile-line" d="M0 74H60C78 74 82 58 100 58H150" />
        </svg>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use "@/assets/variables";

.tray-desk {
  position: relative;
  aspect-ratio: 1 / 1.02;
  overflow: hidden;
  border-radius: 30px;
  background: #0a5c63;
  color: variables.$night-text;

  &::before {
    content: "";
    position: absolute;
    top: 52%;
    left: -10%;
    width: 120%;
    aspect-ratio: 1;
    border-radius: 24%;
    background: #0d747a;
  }
}

.tray-bar {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: row-reverse;
  gap: 16px;
  align-items: center;
  height: 56px;
  padding: 0 22px;
  background: #063f45;
}

.tray-clock {
  font: 600 16px variables.$title-font;
}

.tray-other {
  width: 18px;
  height: 12px;
  border-radius: 4px;
  background: #4f8f95;
}

.tray-icon {
  width: 46px;
  height: 46px;
  padding: 9px;
  border-radius: 12px;
  transition: background 0.25s;

  &[aria-expanded="true"] {
    background: #0d747a;
  }

  @media (hover: hover) {
    &:hover {
      background: #0d747a;
    }
  }
}

.tray-menu {
  position: absolute;
  top: 62px;
  right: 26px;
  z-index: 3;
  width: min(290px, 78%);
  padding: 8px;
  border-radius: 18px;
  background: #fff;
  box-shadow: 0 30px 60px -24px rgb(0 20 24 / 70%);
  color: variables.$ink;
  transform-origin: 85% 0;
  transition:
    transform 0.3s variables.$lid,
    opacity 0.2s,
    visibility 0.3s;
}

.tray-menu--closed {
  opacity: 0;
  visibility: hidden;
  transform: scaleY(0.2);
}

.tray-separator {
  height: 1px;
  margin: 6px 12px;
  border: 0;
  background: variables.$line;
}

.tray-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  min-height: 46px;
  padding: 0 14px;
  border-radius: 11px;
  font-size: 16px;
  font-weight: 500;
  text-align: left;
  transition: background 0.2s;

  @media (hover: hover) {
    &:hover {
      background: variables.$hover;
    }
  }
}

.tray-item--switch {
  &::after {
    content: "";
    width: 40px;
    height: 24px;
    border-radius: 9px;
    background: radial-gradient(circle, #fff 0 0) 4px 50% / 16px 16px no-repeat #71868b;
    transition:
      background-position 0.25s variables.$lid,
      background-color 0.25s;
  }

  &[aria-checked="true"]::after {
    background-color: variables.$brand;
    background-position: 20px 50%;
  }
}

.tray-window {
  position: absolute;
  right: 16%;
  bottom: -3%;
  left: 9%;
  overflow: hidden;
  border-radius: 20px;
  background: #fff;
  box-shadow: 0 30px 60px -24px rgb(0 20 24 / 70%);
  color: variables.$ink;
  transform-origin: 92% -90%;
  transition:
    transform 0.55s variables.$lid,
    opacity 0.3s;
}

.tray-window--away {
  opacity: 0;
  transform: scale(0.06);
}

.tray-tiles {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
  padding: 14px;
  background: variables.$window;
}

.tray-tile {
  display: block;
  width: 100%;
  height: 86px;
  border-radius: 14px;
  background: #fff;
  box-shadow: inset 0 0 0 1px variables.$line;
  fill: currentcolor;
}

.tray-tile--wide {
  grid-column: 1 / -1;
  height: 112px;
}

.tray-tile-area {
  fill: variables.$brand;
  opacity: 0.13;
}

.tray-tile-line {
  fill: none;
  stroke: variables.$brand;
  stroke-width: 3;
}
</style>
