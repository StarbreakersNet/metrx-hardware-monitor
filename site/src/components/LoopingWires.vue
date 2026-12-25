<script setup lang="ts">
import { computed, reactive, useTemplateRef } from "vue";
import ChipEye from "@/components/ChipEye.vue";
import { useAnimation } from "@/composables/useAnimation";
import { approach, mix } from "@/utils/math";

const CENTER_X = 232;
const CENTER_Y = 260;
const PIN_GAP = 26;
const CHIP_EDGE = 74;
const HUB_EDGE = 548;
const CUT_LENGTH = 0.12;

const { isCut, label } = defineProps<{
  /** Le fil vers GitHub est coupé */
  isCut: boolean;
  label: string;
}>();

/** Un fil part d'une broche, va jusqu'au bord de la maison et revient. */
function horizontalLoop(side: 1 | -1, bend: 1 | -1, reach: number) {
  const start = `M${CENTER_X + side * CHIP_EDGE} ${CENTER_Y + bend * PIN_GAP}`;
  const turn = `q${side * 18} 0 ${side * 18} ${bend * 18}v${bend * 18}q0 ${bend * 18} ${-side * 18} ${bend * 18}`;
  return `${start}h${side * reach}${turn}h${-side * (reach - 34)}`;
}

function verticalLoop(side: 1 | -1, bend: 1 | -1) {
  const start = `M${CENTER_X + bend * PIN_GAP} ${CENTER_Y + side * CHIP_EDGE}`;
  const turn = `q0 ${side * 18} ${bend * 18} ${side * 18}h${bend * 18}q${bend * 18} 0 ${bend * 18} ${-side * 18}`;
  return `${start}v${side * 82}${turn}v${-side * 48}`;
}

const LOOPS = [
  horizontalLoop(-1, -1, 74),
  horizontalLoop(-1, 1, 74),
  verticalLoop(-1, -1),
  verticalLoop(-1, 1),
  verticalLoop(1, -1),
  verticalLoop(1, 1),
  horizontalLoop(1, -1, 60),
  horizontalLoop(1, 1, 60),
];

const drawingRef = useTemplateRef("drawingRef");
const wire = reactive({ length: 1, flow: 0 });

const outsidePath = computed(() => {
  const start = CENTER_X + CHIP_EDGE;
  return `M${start} ${CENTER_Y}H${start + (HUB_EDGE - start) * wire.length}`;
});
const hubOpacity = computed(() => mix(0.3, 1, (wire.length - CUT_LENGTH) / (1 - CUT_LENGTH)));

function pulseStyle(index: number) {
  const part = (wire.flow * 0.34 + index * 0.37) % 1.25;
  return { strokeDashoffset: -part * 100, opacity: part < 0.94 ? 1 : 0 };
}

useAnimation(
  drawingRef,
  ({ seconds, realSeconds }) => {
    const goal = isCut ? CUT_LENGTH : 1;
    wire.flow += seconds;
    wire.length = seconds ? mix(wire.length, goal, approach(realSeconds, 6)) : goal;
  },
  { runsWhenPaused: true }
);
</script>

<template>
  <svg ref="drawingRef" class="looping-wires" viewBox="0 0 640 520" role="img" :aria-label="label">
    <rect class="looping-wires-house" x="18" y="26" width="428" height="468" rx="28" />
    <path v-for="path in LOOPS" :key="path" class="looping-wires-wire" :d="path" />
    <path class="looping-wires-wire looping-wires-wire--outside" :d="outsidePath" />
    <path
      v-for="(path, index) in LOOPS"
      :key="path"
      class="looping-wires-pulse"
      pathLength="100"
      :style="pulseStyle(index)"
      :d="path" />
    <path
      v-if="!isCut"
      class="looping-wires-pulse"
      pathLength="100"
      :style="pulseStyle(LOOPS.length)"
      :d="outsidePath" />
    <g :opacity="hubOpacity">
      <circle class="looping-wires-hub" cx="592" cy="260" r="44" />
      <path
        class="looping-wires-github"
        transform="translate(566 234) scale(2.17)"
        d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2c-3.3.7-4-1.6-4-1.6-.6-1.4-1.4-1.8-1.4-1.8-1-.7.1-.7.1-.7 1.2 0 1.9 1.2 1.9 1.2 1 1.8 2.8 1.3 3.5 1 0-.8.4-1.3.7-1.6-2.7-.3-5.5-1.3-5.5-6 0-1.2.5-2.3 1.3-3.1-.2-.4-.6-1.6 0-3.2 0 0 1-.3 3.4 1.2a11.5 11.5 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.6 1.6.2 2.8 0 3.2.9.8 1.3 1.9 1.3 3.2 0 4.6-2.8 5.6-5.5 5.9.5.4.9 1 .9 2.2v3.3c0 .3.1.7.8.6A12 12 0 0 0 12 .5" />
    </g>
    <chip-eye
      class="looping-wires-chip"
      x="152"
      y="180"
      width="160"
      height="160"
      :gaze="isCut ? [0, 0] : [1, 0]"
      :lid="isCut ? 0.55 : 0" />
  </svg>
</template>

<style lang="scss" scoped>
@use "@/assets/variables";

.looping-wires {
  display: block;
  width: 100%;
  height: auto;
  overflow: visible;
}

.looping-wires-house {
  fill: #c4fbf7;
}

.looping-wires-wire,
.looping-wires-pulse {
  fill: none;
  stroke-linecap: round;
}

.looping-wires-wire {
  stroke: #0a7f84;
  stroke-width: 9;
}

.looping-wires-wire--outside {
  stroke: variables.$deep;
}

.looping-wires-pulse {
  stroke: #fff;
  stroke-width: 6;
  stroke-dasharray: 7 193;
}

.looping-wires-hub {
  fill: variables.$deep;
}

.looping-wires-github {
  fill: #fff;
}

.looping-wires-chip {
  color: variables.$deep;
}
</style>
