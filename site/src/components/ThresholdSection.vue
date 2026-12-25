<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import ChipEye from "@/components/ChipEye.vue";
import PlaybackToggle from "@/components/PlaybackToggle.vue";
import { useAnimation } from "@/composables/useAnimation";
import { useSite } from "@/composables/useSite";
import { clamp } from "@/utils/math";

const MIN = 30;
const MAX = 100;
const CURVE_POINTS = 120;
const CURVE_SECONDS = 26;
const LIDS = { normal: 0.45, warning: 0.15, danger: 0 };

const { text } = useSite();
const gaugeRef = useTemplateRef("gaugeRef");

const warning = ref(70);
const danger = ref(82);
const time = ref(9);

function temperatureAt(moment: number) {
  const value =
    67 + 19 * Math.sin(moment * 0.42) + 3 * Math.sin(moment * 1.3) + 1.2 * Math.sin(moment * 3.1);
  return clamp(value, MIN, MAX);
}

function heightOf(value: number) {
  return 290 - ((value - MIN) / (MAX - MIN)) * 270;
}

const temperature = computed(() => temperatureAt(time.value));
const level = computed(() => {
  if (temperature.value >= danger.value) {
    return "danger";
  }
  return temperature.value >= warning.value ? "warning" : "normal";
});
const curve = computed(() =>
  Array.from({ length: CURVE_POINTS + 1 }, (_, point) => {
    const part = point / CURVE_POINTS;
    const y = heightOf(temperatureAt(time.value - (1 - part) * CURVE_SECONDS));
    return `${point ? "L" : "M"}${(part * 1000).toFixed(1)} ${y.toFixed(1)}`;
  }).join("")
);

/** L'avertissement ne passe jamais au-dessus du danger : l'un pousse l'autre. */
function setWarning(event: Event) {
  warning.value = Number((event.target as HTMLInputElement).value);
  danger.value = Math.max(danger.value, warning.value);
}

function setDanger(event: Event) {
  danger.value = Number((event.target as HTMLInputElement).value);
  warning.value = Math.min(warning.value, danger.value);
}

useAnimation(gaugeRef, ({ seconds }) => (time.value += seconds));
</script>

<template>
  <section id="thresholds" class="threshold-section">
    <div ref="gaugeRef" class="threshold-gauge" :class="`threshold-gauge--${level}`">
      <div>
        <h2 class="threshold-title">{{ text.thresholds.title }}</h2>
        <p class="threshold-text">{{ text.thresholds.text }}</p>
      </div>
      <div class="threshold-now" aria-hidden="true">
        <chip-eye class="threshold-eye" :gaze="[1, 0.1]" :lid="LIDS[level]" />
        <div class="threshold-reading">
          <span class="threshold-state">{{ text.thresholds.states[level] }}</span>
          <span class="threshold-value">
            <span v-text="temperature.toFixed(0)"></span>
            <span class="threshold-unit">°C</span>
          </span>
        </div>
      </div>
      <svg
        class="threshold-chart"
        viewBox="0 0 1000 300"
        preserveAspectRatio="none"
        role="img"
        :aria-label="text.thresholds.drawing">
        <path class="threshold-area" :d="`${curve}L1000 300L0 300z`" />
        <line
          class="threshold-line threshold-line--warning"
          x1="0"
          x2="1000"
          :y1="heightOf(warning)"
          :y2="heightOf(warning)" />
        <line
          class="threshold-line"
          x1="0"
          x2="1000"
          :y1="heightOf(danger)"
          :y2="heightOf(danger)" />
        <path class="threshold-curve" :d="curve" />
      </svg>
      <div class="threshold-tools">
        <playback-toggle />
        <label class="threshold-control">
          <span>{{ text.thresholds.warning }}</span>
          <output class="threshold-output">{{ warning }}&nbsp;°C</output>
          <input
            class="threshold-slider"
            type="range"
            autocomplete="off"
            :min="MIN"
            :max="MAX"
            :value="warning"
            @input="setWarning($event)" />
        </label>
        <label class="threshold-control">
          <span>{{ text.thresholds.danger }}</span>
          <output class="threshold-output">{{ danger }}&nbsp;°C</output>
          <input
            class="threshold-slider"
            type="range"
            autocomplete="off"
            :min="MIN"
            :max="MAX"
            :value="danger"
            @input="setDanger($event)" />
        </label>
      </div>
    </div>
  </section>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/variables";

$padding: clamp(24px, 4.4vw, 64px);

.threshold-section {
  @include mixins.section;

  padding-top: 0;
}

.threshold-gauge {
  @include mixins.page;

  --gauge: #{variables.$bright};
  --gauge-text: #{variables.$deep};

  position: relative;
  isolation: isolate;
  display: grid;
  grid-template-rows: auto 1fr auto;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  min-height: min(860px, 92vh);
  padding: $padding;
  overflow: hidden;
  border-radius: 34px;
  background: var(--gauge);
  color: var(--gauge-text);
  transition:
    background 0.7s,
    color 0.5s;
}

.threshold-gauge--warning {
  --gauge: #{variables.$sun};
  --gauge-text: #2b1a04;
}

.threshold-gauge--danger {
  --gauge: #{variables.$red};
  --gauge-text: #fff;
}

.threshold-title {
  max-width: 8.5em;
  font-size: clamp(36px, 4.6vw, 72px);
}

.threshold-text {
  max-width: 25em;
  margin-top: 18px;
}

.threshold-now {
  display: flex;
  gap: 22px;
  align-items: flex-start;
  justify-content: flex-end;
  text-align: right;
}

.threshold-eye {
  flex: none;
  width: clamp(54px, 6vw, 88px);
  margin-top: 8px;
}

.threshold-reading {
  min-width: 4.2em;
}

.threshold-state {
  display: block;
  font-size: 19px;
  font-weight: 600;
}

.threshold-value {
  @include mixins.figure(clamp(84px, 13.5vw, 214px), 0.86);

  display: block;
  margin-top: 8px;
  letter-spacing: -0.06em;
}

.threshold-unit {
  margin-left: 0.08em;
  font-size: 0.36em;
  letter-spacing: -0.02em;
  vertical-align: 0.92em;
}

.threshold-chart {
  position: relative;
  z-index: -1;
  grid-column: 1 / -1;
  align-self: end;
  width: calc(100% + 2 * #{$padding});
  height: 100%;
  min-height: 270px;
  margin-inline: calc(-1 * #{$padding});
}

.threshold-curve,
.threshold-line {
  stroke: currentcolor;
  vector-effect: non-scaling-stroke;
}

.threshold-curve {
  fill: none;
  stroke-width: 4;
  stroke-linejoin: round;
}

.threshold-line {
  stroke-width: 2;
  stroke-linecap: round;
}

.threshold-line--warning {
  stroke-dasharray: 3 9;
}

.threshold-area {
  fill: currentcolor;
  opacity: 0.1;
}

.threshold-tools {
  display: grid;
  grid-template-columns: auto 1fr 1fr;
  grid-column: 1 / -1;
  gap: 16px 34px;
  align-items: center;
  margin-top: 10px;
}

.threshold-control {
  display: grid;
  grid-template-columns: 1fr auto;
  font-size: 17px;
  font-weight: 600;
}

.threshold-output {
  font: 700 20px/1.4 variables.$title-font;
}

@mixin slider-track {
  height: 4px;
  border-radius: 4px;
  background: currentcolor;
}

@mixin slider-thumb {
  width: 30px;
  height: 30px;
  border: 0;
  border-radius: 9px;
  background: currentcolor;
  box-shadow: 0 0 0 5px var(--gauge);
  transition: transform 0.25s variables.$lid;
}

.threshold-slider {
  grid-column: 1 / -1;
  width: 100%;
  height: 44px;
  margin: 0;
  background: none;
  color: inherit;
  cursor: pointer;
  appearance: none;

  &::-webkit-slider-runnable-track {
    @include slider-track;
  }

  &::-moz-range-track {
    @include slider-track;
  }

  &::-webkit-slider-thumb {
    @include slider-thumb;

    margin-top: -13px;
    appearance: none;
  }

  &::-moz-range-thumb {
    @include slider-thumb;
  }

  &:active::-webkit-slider-thumb {
    transform: scale(1.15);
  }

  &:active::-moz-range-thumb {
    transform: scale(1.15);
  }
}

@media (max-width: variables.$narrow) {
  .threshold-gauge {
    grid-template-rows: auto auto 1fr auto;
    grid-template-columns: minmax(0, 1fr);
    gap: 20px 0;
    border-radius: 26px;
  }

  .threshold-now {
    justify-content: flex-start;
    text-align: left;
  }

  .threshold-chart {
    min-height: 190px;
  }

  .threshold-tools {
    grid-template-columns: 1fr;
    gap: 12px;
  }
}
</style>
