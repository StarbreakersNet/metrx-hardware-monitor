<script setup lang="ts">
import { chipPath, PINS, pupilRect, type Gaze } from "@/utils/chip";

const { chapter } = defineProps<{
  /** 0 les deux essais, 1 les premiers graphiques, 2 le passage à Tauri, 3 du PC au Mac */
  chapter: number;
}>();

const CHIP = chipPath(0);
const PUPILS = (
  [
    [-0.7, 0],
    [0.8, -0.6],
  ] as Gaze[]
).map(gaze => pupilRect(gaze, 0));
const STEP = 34;
const CHARTS = [
  { name: "hot", bottom: 104, values: [18, 20, 19, 26, 38, 47, 52, 50, 55, 57, 54, 58] },
  { name: "busy", bottom: 184, values: [10, 34, 22, 48, 40, 54, 30, 44, 56, 38, 50, 46] },
  { name: "calm", bottom: 264, values: [22, 24, 24, 25, 33, 34, 34, 36, 36, 35, 37, 37] },
].map(({ name, bottom, values }) => {
  const points = values.map((value, index) => ({ cx: 53 + index * STEP, cy: bottom - value }));
  return { name, bottom, points, line: `M${points.map(({ cx, cy }) => `${cx} ${cy}`).join("L")}` };
});
</script>

<template>
  <svg
    class="chapter-drawing"
    :class="`chapter-drawing--${chapter}`"
    viewBox="0 0 480 300"
    aria-hidden="true">
    <template v-if="chapter === 0">
      <path class="chapter-trace" d="M0 78H196l14 -14M0 106H176l14 14" />
      <rect class="chapter-ghost" x="306" y="46" width="92" height="92" rx="20" />
      <path class="chapter-trace" d="M0 214H310" />
      <g transform="translate(290 152) scale(1.94)">
        <rect v-for="(pin, index) in PINS" :key="index" v-bind="pin" rx="2.2" />
        <path fill-rule="evenodd" :d="CHIP" />
        <rect v-bind="PUPILS[0]" />
      </g>
      <text x="40" y="56" font-size="30">2022</text>
      <text x="40" y="194" font-size="30">2024</text>
    </template>
    <template v-else-if="chapter === 1">
      <g
        v-for="{ name, bottom, points, line } in CHARTS"
        :key="name"
        :class="`chapter-chart--${name}`">
        <path class="chapter-axis" :d="`M36 ${bottom}H444`" />
        <path class="chapter-area" :d="`${line}V${bottom}H53z`" />
        <path class="chapter-line" :d="line" />
        <circle v-for="point in points" :key="point.cx" v-bind="point" r="5.5" />
      </g>
    </template>
    <template v-else-if="chapter === 2">
      <rect class="chapter-ghost" x="52" y="136" width="112" height="112" rx="22" />
      <path
        class="chapter-ghost chapter-ghost--holes"
        d="M76 118H142M76 266H142M34 160V226M182 160V226" />
      <path class="chapter-trace chapter-trace--jump" d="M108 108C130 30 232 14 300 58" />
      <path class="chapter-trace chapter-trace--jump" d="M274 62l28 -3 -8 -27" />
      <rect class="chapter-socket" x="250" y="82" width="196" height="196" rx="34" />
      <g class="chapter-chip" transform="translate(268 100) scale(2.5)">
        <rect v-for="(pin, index) in PINS" :key="index" v-bind="pin" rx="2.2" />
        <path fill-rule="evenodd" :d="CHIP" />
        <rect v-bind="PUPILS[1]" />
      </g>
    </template>
    <template v-else>
      <path class="chapter-case" d="M116 176h56l10 34h-76z" />
      <rect class="chapter-case" x="78" y="204" width="132" height="11" rx="5.5" />
      <rect class="chapter-case" x="26" y="58" width="240" height="124" rx="14" />
      <rect class="chapter-sky" x="35" y="67" width="222" height="106" rx="6" />
      <path
        class="chapter-hill"
        d="M35 146l44 -42 34 30 46 -52 44 48 24 -20 30 26v31a6 6 0 0 1 -6 6H41a6 6 0 0 1 -6 -6z" />
      <rect class="chapter-hidden" x="118" y="86" width="96" height="66" rx="8" />
      <path
        class="chapter-trace chapter-trace--wave"
        d="M300 68a42 42 0 0 1 42 42M300 42a68 68 0 0 1 68 68" />
      <circle class="chapter-source" cx="300" cy="108" r="9" />
      <rect class="chapter-case" x="246" y="132" width="196" height="126" rx="13" />
      <rect class="chapter-case" x="228" y="254" width="232" height="13" rx="6.5" />
      <rect class="chapter-screen" x="254" y="140" width="180" height="110" rx="6" />
      <g
        v-for="[x, y] in [
          [262, 148],
          [348, 148],
          [262, 199],
          [348, 199],
        ]"
        :key="`${x}-${y}`">
        <rect class="chapter-tile" :x="x" :y="y" width="78" height="43" rx="6" />
        <path
          class="chapter-curve"
          :class="{ 'chapter-curve--remote': y > 150 }"
          :transform="`translate(${x} ${y})`"
          :d="y > 150 ? 'M9 18l13 -6 13 9 15 -11 19 7' : 'M9 31l14 -5 14 4 14 -7 18 5'" />
      </g>
    </template>
  </svg>
</template>

<style lang="scss" scoped>
@use "@/assets/variables";

.chapter-drawing {
  display: block;
  width: 100%;
  height: auto;
  border-radius: 24px;
  color: variables.$deep;
  fill: currentcolor;
  font-family: variables.$title-font;
  font-weight: 700;
}

.chapter-drawing--0 {
  background: variables.$sun;
}

.chapter-drawing--1 {
  background: variables.$night;
}

.chapter-drawing--2 {
  background: variables.$aqua;
}

.chapter-drawing--3 {
  background: variables.$brand;
}

.chapter-trace,
.chapter-ghost {
  fill: none;
  stroke: currentcolor;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.chapter-trace {
  stroke-width: 9;
}

.chapter-trace--jump {
  stroke: variables.$brand;
}

.chapter-trace--wave {
  stroke: variables.$bright;
}

.chapter-ghost {
  stroke-width: 5;
  stroke-dasharray: 3 13;
}

.chapter-ghost--holes {
  stroke-width: 9;
  stroke-dasharray: 0.1 32;
}

.chapter-chart--hot {
  color: variables.$sun;
}

.chapter-chart--busy {
  color: variables.$bright;
}

.chapter-chart--calm {
  color: variables.$aqua;
}

.chapter-axis {
  stroke: variables.$night-field;
  stroke-width: 4;
  stroke-linecap: round;
}

.chapter-area {
  opacity: 0.2;
}

.chapter-line {
  fill: none;
  stroke: currentcolor;
  stroke-width: 5;
  stroke-linejoin: round;
}

.chapter-socket {
  fill: #7fdcd8;
}

.chapter-chip {
  fill: variables.$brand;
}

.chapter-sky {
  fill: variables.$sun;
}

.chapter-hill {
  fill: #ee7a3b;
}

.chapter-hidden {
  fill: none;
  stroke: #fff;
  stroke-width: 4;
  stroke-dasharray: 9 8;
}

.chapter-source {
  fill: variables.$bright;
}

.chapter-screen {
  fill: variables.$window;
}

.chapter-tile {
  fill: #fff;
  stroke: variables.$line;
  stroke-width: 1.5;
}

.chapter-curve {
  fill: none;
  stroke: variables.$brand;
  stroke-width: 4;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.chapter-curve--remote {
  stroke: #614afc;
}
</style>
