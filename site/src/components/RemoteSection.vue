<script setup lang="ts">
import { IconAccessPoint, IconAccessPointOff } from "@tabler/icons-vue";
import { computed, ref, useTemplateRef } from "vue";
import ActionButton from "@/components/ActionButton.vue";
import MetricTile from "@/components/MetricTile.vue";
import PlaybackToggle from "@/components/PlaybackToggle.vue";
import RemoteGame from "@/components/RemoteGame.vue";
import SectionHeading from "@/components/SectionHeading.vue";
import WindowBar from "@/components/WindowBar.vue";
import { useAnimation } from "@/composables/useAnimation";
import { MACHINE_COLORS, PAIRING_CODE, useMachineLink } from "@/composables/useMachineLink";
import { useSite } from "@/composables/useSite";
import { curveOf } from "@/utils/dashboard/curve";
import { SAMPLES, type TileKey } from "@/utils/dashboard/samples";

const SHOWCASE_SECONDS = 4.5;

interface Reading {
  key: TileKey;
  valueAt: (time: number) => number;
}

const LOCAL_READINGS: Reading[] = [
  { key: "cpuUsage", valueAt: time => 12 + 5 * Math.sin(time * 0.8) + 3 * Math.sin(time * 2.1) },
  { key: "memory", valueAt: time => 11.4 + 0.4 * Math.sin(time * 0.3) },
];
const REMOTE_READINGS: Reading[] = [
  { key: "cpuUsage", valueAt: time => 54 + 9 * Math.sin(time * 0.9) + 5 * Math.sin(time * 2.6) },
  { key: "gpuTemperature", valueAt: time => 72 + 5 * Math.sin(time * 0.35) },
];

const { text } = useSite();
const { state, isOn, isLinked, color, typedDigits, gap, toggleLink, togglePower, advance } =
  useMachineLink();

const sceneRef = useTemplateRef("sceneRef");
const time = ref(16);
const remoteTime = ref(9);
const flow = ref(0.4);

const isTouched = ref(false);
let step = 0;
let untilNextStep = 4;

const showcase = [
  togglePower,
  togglePower,
  () => (color.value = MACHINE_COLORS[2]),
  toggleLink,
  toggleLink,
  () => (color.value = MACHINE_COLORS[0]),
];

function change(apply: () => void) {
  isTouched.value = true;
  apply();
}

function seriesOf({ key, valueAt }: Reading, now: number, end = 1) {
  const curve = curveOf(valueAt, { top: SAMPLES[key].max, time: now, end });
  return [{ key, value: valueAt(now), curve }];
}

const isReceiving = computed(() => isLinked.value && isOn.value);
const codeOnScreen = computed(() =>
  state.value === "pairing" ? { label: text.remote.code, value: PAIRING_CODE } : undefined
);
const status = computed(() => {
  const { linked, off, apart, pairing } = text.remote.states;
  if (!isLinked.value) {
    return state.value === "pairing" ? pairing : apart;
  }
  return isOn.value ? linked : off;
});

useAnimation(sceneRef, ({ seconds }) => {
  advance(seconds);
  time.value += seconds;
  if (isOn.value) {
    remoteTime.value += seconds;
  }
  if (isReceiving.value) {
    flow.value = (flow.value + seconds * 0.55) % 1;
  }
  if (!isTouched.value && seconds) {
    untilNextStep -= seconds;
    if (untilNextStep < 0) {
      untilNextStep = SHOWCASE_SECONDS;
      showcase[step % showcase.length]();
      step += 1;
    }
  }
});
</script>

<template>
  <section id="remote" class="remote-section">
    <div class="remote-page">
      <section-heading :title="text.remote.title" :text="text.remote.text" />
      <div ref="sceneRef" class="remote-scene" role="img" :aria-label="text.remote.drawing">
        <remote-game
          class="remote-computer"
          :time="remoteTime"
          :is-on="isOn"
          :code="codeOnScreen" />
        <svg
          v-for="{ name, viewBox, path } in [
            { name: 'wide', viewBox: '0 0 1000 110', path: 'M556 46H812q26 0 26 26V116' },
            { name: 'narrow', viewBox: '0 0 1000 150', path: 'M760 -80V156' },
          ]"
          :key="name"
          class="remote-wire"
          :class="[`remote-wire--${name}`, { 'remote-wire--silent': !isReceiving }]"
          :viewBox="viewBox"
          aria-hidden="true">
          <path class="remote-wire-line" :d="path" />
          <path
            v-for="pulse in isReceiving ? 3 : 0"
            :key="pulse"
            class="remote-wire-pulse"
            pathLength="100"
            :stroke-dashoffset="-((flow + pulse / 3) % 1) * 100"
            :d="path" />
        </svg>
        <div class="remote-laptop">
          <div class="remote-lid">
            <window-bar />
            <div class="remote-tiles">
              <metric-tile
                v-for="reading in LOCAL_READINGS"
                :key="reading.key"
                v-bind="text.dashboard.tiles[reading.key]"
                :series="seriesOf(reading, time)" />
              <template v-if="isLinked">
                <metric-tile
                  v-for="reading in REMOTE_READINGS"
                  :key="`remote-${reading.key}`"
                  class="remote-tile"
                  v-bind="text.dashboard.tiles[reading.key]"
                  :series="seriesOf(reading, remoteTime, 1 - gap)"
                  :machine="{ color, isOnline: isOn }" />
              </template>
              <div v-else class="remote-pairing">
                <span class="remote-pairing-title">{{ text.remote.enterCode }}</span>
                <span class="remote-pairing-digits">
                  <i
                    v-for="(digit, index) in PAIRING_CODE"
                    :key="index"
                    class="remote-pairing-digit">
                    {{ index < typedDigits ? digit : "" }}
                  </i>
                </span>
              </div>
            </div>
          </div>
          <div class="remote-base"></div>
        </div>
      </div>
      <div class="remote-tools">
        <playback-toggle />
        <action-button
          tone="ink"
          :labels="[text.remote.link, text.remote.unlink]"
          :current="Number(state !== 'apart')"
          @click="change(toggleLink)" />
        <action-button
          tone="ink"
          :labels="[text.remote.turnOff, text.remote.turnOn]"
          :current="Number(!isOn)"
          @click="change(togglePower)" />
        <div class="remote-colors" role="group" :aria-label="text.remote.color">
          <component
            :is="isOn ? IconAccessPoint : IconAccessPointOff"
            class="remote-colors-icon"
            :style="{ color }" />
          <button
            v-for="(choice, index) in MACHINE_COLORS"
            :key="choice"
            type="button"
            class="remote-color"
            :style="{ '--color': choice }"
            :aria-label="`${text.remote.color} ${index + 1}`"
            :aria-pressed="choice === color"
            @click="change(() => (color = choice))"></button>
        </div>
      </div>
      <p class="remote-status" :aria-live="isTouched ? 'polite' : 'off'">{{ status }}</p>
    </div>
  </section>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/tile-themes";
@use "@/assets/variables";

.remote-section {
  @include mixins.section;

  overflow: clip;
  background: variables.$brand;
  color: #fff;
}

.remote-page {
  @include mixins.page;
}

.remote-scene {
  display: grid;
  align-items: start;
  margin-top: clamp(10px, 3vh, 30px);

  > * {
    grid-area: 1 / 1;
  }
}

.remote-computer {
  width: 56%;
}

.remote-wire {
  width: 100%;
  overflow: visible;
}

.remote-wire--narrow {
  display: none;
}

.remote-wire-line,
.remote-wire-pulse {
  fill: none;
  stroke-linecap: round;
}

.remote-wire-line {
  stroke: variables.$bright;
  stroke-width: 9;
  transition: stroke 0.4s;
}

.remote-wire--silent .remote-wire-line {
  stroke: #03585d;
}

.remote-wire-pulse {
  stroke: #fff;
  stroke-width: 6;
  stroke-dasharray: 5 195;
}

.remote-laptop {
  justify-self: end;
  width: 55%;
  margin-top: 11%;
}

.remote-lid {
  @include tile-themes.light;

  position: relative;
  overflow: hidden;
  border: 12px solid variables.$deep;
  border-radius: 24px 24px 0 0;
}

.remote-base {
  height: 18px;
  margin-inline: -3.4%;
  border-radius: 4px 4px 16px 16px;
  background: #0a3b3a;
}

.remote-tiles {
  --tile-height: 148px;

  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  padding: 14px;
}

.remote-tile {
  animation: remote-arrival 0.5s variables.$lid;
}

@keyframes remote-arrival {
  from {
    opacity: 0;
    transform: scale(0.86);
  }
}

.remote-pairing {
  display: grid;
  grid-column: 1 / -1;
  gap: 14px;
  place-content: center;
  height: var(--tile-height);
  border: 2px dashed variables.$square;
  border-radius: 14px;
  text-align: center;
}

.remote-pairing-title {
  font-size: 15px;
  font-weight: 600;
}

.remote-pairing-digits {
  display: flex;
  gap: 7px;
  justify-content: center;
}

.remote-pairing-digit {
  display: grid;
  place-items: center;
  width: 38px;
  height: 48px;
  border-radius: 9px;
  background: #fff;
  box-shadow: inset 0 0 0 1.5px variables.$square;
  font: 700 26px variables.$title-font;
}

.remote-tools {
  @include mixins.controls;

  margin-top: clamp(26px, 5vh, 44px);
}

.remote-colors {
  display: flex;
  gap: 2px;
  align-items: center;
  min-height: 54px;
  padding: 0 8px 0 14px;
  border-radius: 15px;
  background: #fff;
}

.remote-colors-icon {
  width: 26px;
  height: 26px;
  margin-right: 6px;
}

.remote-color {
  display: grid;
  place-items: center;
  width: 36px;
  height: 44px;
  padding: 0;

  &::before {
    content: "";
    width: 22px;
    height: 22px;
    border-radius: 7px;
    background: var(--color);
    transition: box-shadow 0.2s;
  }

  &[aria-pressed="true"]::before {
    box-shadow:
      0 0 0 2px #fff,
      0 0 0 4px var(--color);
  }
}

.remote-status {
  min-height: 1.6em;
  margin-top: 18px;
  font-weight: 600;
}

@media (max-width: variables.$narrow) {
  .remote-scene > * {
    grid-area: auto;
  }

  .remote-computer,
  .remote-laptop {
    width: 100%;
  }

  .remote-laptop {
    margin-top: 0;
  }

  .remote-lid {
    border-width: 9px;
  }

  .remote-base {
    margin-inline: -8px;
  }

  .remote-wire--wide {
    display: none;
  }

  .remote-wire--narrow {
    display: block;
  }

  .remote-tiles {
    --tile-height: 138px;

    gap: 8px;
    padding: 9px;
  }

  .remote-pairing-digit {
    width: 32px;
    height: 42px;
  }

  .remote-color {
    width: 32px;
  }
}
</style>
