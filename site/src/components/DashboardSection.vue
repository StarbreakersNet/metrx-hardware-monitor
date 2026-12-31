<script setup lang="ts">
import { nextTick, ref, useTemplateRef } from "vue";
import ActionButton from "@/components/ActionButton.vue";
import ChipEye from "@/components/ChipEye.vue";
import DashboardTile from "@/components/DashboardTile.vue";
import PlaybackToggle from "@/components/PlaybackToggle.vue";
import SectionHeading from "@/components/SectionHeading.vue";
import WindowBar from "@/components/WindowBar.vue";
import { useAnimation } from "@/composables/useAnimation";
import { useReducedMotion } from "@/composables/useReducedMotion";
import { useSite } from "@/composables/useSite";
import { useTileBoard } from "@/composables/useTileBoard";
import { useTileDrag } from "@/composables/useTileDrag";
import { useTileMotion } from "@/composables/useTileMotion";
import { TILE_KEYS, type TileKey } from "@/utils/dashboard/samples";
import { clamp } from "@/utils/math";

const SHOWCASE_SECONDS = 3.4;
const COLUMN_CHOICES = [2, 3, 4];

const { text } = useSite();
const isReduced = useReducedMotion();
const {
  hidden,
  columns,
  wide,
  isFitted,
  isMerged,
  isDark,
  shown,
  shownColumns,
  spans,
  narrowSpans,
  showcase,
  moveTo,
  toggleTile,
  toggleWidth,
  setMerged,
} = useTileBoard();

const windowRef = useTemplateRef("windowRef");
const gridRef = useTemplateRef("gridRef");
const { rearrange, settle } = useTileMotion(gridRef, isReduced);

const time = ref(12);
let isTouched = false;
let step = 0;
let untilNextStep = 3;

/** Dès que quelqu'un s'en sert, la démonstration lui laisse la main. */
function change(apply: () => void) {
  isTouched = true;
  return rearrange(apply);
}

const { draggedKey, start, move, end } = useTileDrag(gridRef, {
  swap: (key, overKey) => rearrange(() => moveTo(key, shown.value.indexOf(overKey)), key),
  drop: settle,
});

function grab(event: PointerEvent) {
  isTouched = true;
  start(event);
}

async function moveWithKeys(event: KeyboardEvent, key: TileKey) {
  const offsets: Record<string, number> = {
    ArrowLeft: -1,
    ArrowRight: 1,
    ArrowUp: -shownColumns.value,
    ArrowDown: shownColumns.value,
  };
  const offset = offsets[event.key];
  if (offset) {
    event.preventDefault();
    const grip = event.target as HTMLElement;
    const last = shown.value.length - 1;
    await change(() => moveTo(key, clamp(shown.value.indexOf(key) + offset, 0, last)));
    // La tuile a changé de place dans la page : elle a perdu le focus
    await nextTick();
    grip.focus();
  }
}

useAnimation(windowRef, ({ seconds }) => {
  time.value += seconds;
  if (!isTouched && seconds) {
    untilNextStep -= seconds;
    if (untilNextStep < 0) {
      untilNextStep = SHOWCASE_SECONDS;
      rearrange(showcase[step % showcase.length]);
      step += 1;
    }
  }
});
</script>

<template>
  <section id="dashboard" class="dashboard-section">
    <div class="dashboard-page">
      <section-heading :title="text.dashboard.title" :text="text.dashboard.text" />
      <div ref="windowRef" class="dashboard-window" :class="{ 'dashboard-window--dark': isDark }">
        <window-bar />
        <div
          ref="gridRef"
          class="dashboard-grid"
          :class="{ 'dashboard-grid--fitted': isFitted }"
          @pointerdown="grab($event)"
          @pointermove="move($event)"
          @pointerup="end()"
          @pointercancel="end()">
          <dashboard-tile
            v-for="(key, index) in shown"
            :key="key"
            :tile="key"
            :time="time"
            :is-merged="isMerged && key === 'memory'"
            :is-wide="wide.has(key)"
            :is-dragged="key === draggedKey"
            :style="{ '--span': spans[index], '--narrow-span': narrowSpans[index] }"
            @resize="change(() => toggleWidth(key))"
            @keydown="moveWithKeys($event, key)" />
          <p v-if="!shown.length" class="dashboard-empty">{{ text.dashboard.empty }}</p>
        </div>
      </div>
      <div class="dashboard-tools">
        <playback-toggle />
        <div class="dashboard-columns" role="group" :aria-label="text.dashboard.columns">
          <span class="dashboard-columns-label">{{ text.dashboard.columns }}</span>
          <button
            v-for="choice in COLUMN_CHOICES"
            :key="choice"
            type="button"
            class="dashboard-column"
            :aria-pressed="columns === choice"
            @click="change(() => (columns = choice))">
            {{ choice }}
          </button>
        </div>
        <action-button
          tone="soft"
          :labels="[text.dashboard.fit, text.dashboard.scroll]"
          :current="Number(isFitted)"
          @click="change(() => (isFitted = !isFitted))" />
        <action-button
          tone="soft"
          :labels="[text.dashboard.merge, text.dashboard.split]"
          :current="Number(isMerged)"
          @click="change(() => setMerged(!isMerged))" />
        <action-button
          tone="soft"
          :labels="[text.dashboard.dark, text.dashboard.light]"
          :current="Number(isDark)"
          @click="change(() => (isDark = !isDark))" />
      </div>
      <div class="dashboard-picks" role="group" :aria-label="text.dashboard.shown">
        <button
          v-for="key in TILE_KEYS"
          :key="key"
          type="button"
          class="dashboard-pick"
          :aria-pressed="!hidden.has(key)"
          @click="change(() => toggleTile(key))">
          <chip-eye
            class="dashboard-pick-eye"
            :lid="hidden.has(key) ? 1 : 0"
            :is-blinking="false" />
          {{ text.dashboard.tiles[key].part }} {{ text.dashboard.tiles[key].metric }}
        </button>
      </div>
    </div>
  </section>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/tile-themes";
@use "@/assets/variables";

$window-height: 432px;

.dashboard-section {
  @include mixins.section;

  padding-top: clamp(50px, 8vh, 96px);
}

.dashboard-page {
  @include mixins.page;
}

.dashboard-window {
  @include tile-themes.light;

  overflow: hidden;
  border: 1px solid var(--tile-line);
  border-radius: 26px;
  box-shadow: 0 50px 90px -60px rgb(0 60 66 / 55%);
  transition:
    background 0.4s,
    color 0.4s,
    border-color 0.4s;
}

.dashboard-window--dark {
  @include tile-themes.dark;
}

.dashboard-grid {
  position: relative;
  display: grid;
  grid-template-columns: repeat(12, minmax(0, 1fr));
  gap: 14px;
  align-content: start;
  height: auto;
  min-height: $window-height;
  padding: 18px;
}

.dashboard-grid--fitted {
  --tile-height: auto;

  grid-auto-rows: minmax(0, 1fr);
  align-content: stretch;
  height: $window-height;
}

.dashboard-tile {
  grid-column: span var(--span);
}

.dashboard-section .dashboard-empty {
  grid-column: 1 / -1;
  align-self: center;
  justify-self: center;
  padding: 80px 0;
  color: var(--tile-soft);
  font-size: 19px;
  text-align: center;
}

.dashboard-tools {
  @include mixins.controls;

  margin-top: 22px;
}

.dashboard-columns {
  display: flex;
  gap: 4px;
  align-items: center;
  padding: 4px;
  border-radius: 15px;
  background: variables.$field;
  font-size: 16px;
  font-weight: 500;
}

.dashboard-columns-label {
  padding: 0 8px 0 14px;
}

.dashboard-column {
  width: 44px;
  height: 40px;
  border-radius: 11px;
  font-weight: 600;
  transition:
    background 0.25s,
    color 0.25s;

  &[aria-pressed="true"] {
    background: variables.$brand;
    color: #fff;
  }

  @media (hover: hover) {
    &[aria-pressed="false"]:hover {
      background: #fff;
    }
  }
}

.dashboard-picks {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
}

.dashboard-pick {
  display: inline-flex;
  gap: 9px;
  align-items: center;
  min-height: 44px;
  padding: 0 15px 0 10px;
  border-radius: 13px;
  background: #fff;
  box-shadow: inset 0 0 0 1px variables.$line;
  font-size: 15px;
  font-weight: 500;
  transition:
    background 0.25s,
    color 0.25s;

  &[aria-pressed="false"] {
    background: none;
    color: variables.$soft;

    .dashboard-pick-eye {
      color: #6f8388;
    }
  }

  @media (hover: hover) {
    &:hover {
      background: variables.$hover;
    }
  }
}

.dashboard-pick-eye {
  width: 26px;
  height: 26px;
  color: variables.$brand;
}

@media (max-width: variables.$narrow) {
  .dashboard-grid {
    gap: 9px;
    padding: 10px;
  }

  .dashboard-tile {
    grid-column: span var(--narrow-span);
  }

  .dashboard-columns {
    display: none;
  }
}
</style>
