<script setup lang="ts">
import { computed, reactive, useTemplateRef } from "vue";
import { useAnimation } from "@/composables/useAnimation";
import { chipPath, PINS, pupilRect, type Gaze } from "@/utils/chip";
import { approach, mix } from "@/utils/math";

const EYE_SPEED = 9;
const BLINK_SPEED = 5;

const {
  gaze = [0, 0],
  lid = 0,
  litPins,
  isBlinking = true,
} = defineProps<{
  /** De -1 à 1 : vers la gauche ou la droite, vers le haut ou le bas */
  gaze?: Gaze;
  /** 0 grand ouvert, 1 fermé */
  lid?: number;
  /** Nombre de broches allumées. Sans lui, elles ont la couleur de la puce */
  litPins?: number;
  isBlinking?: boolean;
}>();

const drawingRef = useTemplateRef("drawingRef");

const eye = reactive({ x: gaze[0], y: gaze[1], lid, blink: 0 });
let nextBlink = 2 + Math.random() * 4;

const closing = computed(() => Math.max(eye.lid, Math.sin(eye.blink * Math.PI) * 0.95));
const path = computed(() => chipPath(closing.value));
const pupil = computed(() => pupilRect([eye.x, eye.y], closing.value));

useAnimation(
  drawingRef,
  ({ seconds, realSeconds }) => {
    const ratio = seconds ? approach(realSeconds, EYE_SPEED) : 1;
    eye.x = mix(eye.x, gaze[0], ratio);
    eye.y = mix(eye.y, gaze[1], ratio);
    eye.lid = mix(eye.lid, lid, ratio);
    if (isBlinking) {
      nextBlink -= seconds;
      eye.blink = Math.max(0, eye.blink - seconds * BLINK_SPEED);
      if (nextBlink < 0) {
        eye.blink = 1;
        nextBlink = 2.5 + Math.random() * 5;
      }
    }
  },
  { runsWhenPaused: true }
);
</script>

<template>
  <svg ref="drawingRef" class="chip-eye" viewBox="0 0 64 64" aria-hidden="true">
    <rect
      v-for="(pin, index) in PINS"
      :key="index"
      class="chip-eye-pin"
      :class="{ 'chip-eye-pin--off': litPins !== undefined && index >= litPins }"
      v-bind="pin"
      rx="2.2" />
    <path fill-rule="evenodd" :d="path" />
    <rect v-bind="pupil" />
  </svg>
</template>

<style lang="scss" scoped>
.chip-eye {
  display: block;
  fill: currentcolor;
}

.chip-eye-pin {
  transition: fill 0.3s;
}

.chip-eye-pin--off {
  fill: #41565d;
}
</style>
