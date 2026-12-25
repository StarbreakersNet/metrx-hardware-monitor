<script setup lang="ts">
import { computed } from "vue";
import { useSite } from "@/composables/useSite";
import { levelOf, sampleAt, sampleCurve, SAMPLES, type TileKey } from "@/utils/dashboard/samples";
import { formatNumber } from "@/utils/typography";

const NBSP = "\u00a0";

const { tile, time, isMerged, isDragged } = defineProps<{
  tile: TileKey;
  time: number;
  /** Montre aussi la mémoire vidéo */
  isMerged: boolean;
  isDragged: boolean;
}>();

const { locale, text } = useSite();

const name = computed(() => (isMerged ? text.dashboard.merged : text.dashboard.tiles[tile]));
const value = computed(() => sampleAt(tile, time));
const curve = computed(() => sampleCurve(tile, time));
const moveLabel = computed(() => text.dashboard.move.replace("{name}", name.value));

function format(key: TileKey, reading: number) {
  const { unit, decimals } = SAMPLES[key];
  const unitText = unit === "gigabytes" ? text.units.gigabytes : unit;
  return `${formatNumber(reading, decimals, locale)}${NBSP}${unitText}`;
}
</script>

<template>
  <div class="dashboard-tile" :class="{ 'dashboard-tile--dragged': isDragged }" :data-tile="tile">
    <small class="dashboard-tile-name">{{ name }}</small>
    <div class="dashboard-tile-values">
      <b
        class="dashboard-tile-value"
        :class="`dashboard-tile-value--${levelOf(tile, value)}`"
        v-text="format(tile, value)"></b>
      <b
        v-if="isMerged"
        class="dashboard-tile-value dashboard-tile-value--second"
        v-text="format('videoMemory', sampleAt('videoMemory', time))"></b>
    </div>
    <button type="button" class="dashboard-tile-grip" data-grip :aria-label="moveLabel">
      <svg class="dashboard-tile-grip-icon" viewBox="0 0 16 16" aria-hidden="true">
        <rect x="2" y="2" width="4.5" height="4.5" rx="1.4" />
        <rect x="9.5" y="2" width="4.5" height="4.5" rx="1.4" />
        <rect x="2" y="9.5" width="4.5" height="4.5" rx="1.4" />
        <rect x="9.5" y="9.5" width="4.5" height="4.5" rx="1.4" />
      </svg>
    </button>
    <svg
      class="dashboard-tile-chart"
      viewBox="0 0 100 84"
      preserveAspectRatio="none"
      aria-hidden="true">
      <path class="dashboard-tile-area" :d="`${curve}L100 84L0 84z`" />
      <path class="dashboard-tile-line" :d="curve" />
      <path
        v-if="isMerged"
        class="dashboard-tile-line dashboard-tile-line--second"
        :d="sampleCurve('videoMemory', time)" />
    </svg>
  </div>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/variables";

.dashboard-tile {
  position: relative;
  height: 176px;
  padding: 14px 16px 0;
  overflow: hidden;
  border: 1px solid var(--tile-line);
  border-radius: 18px;
  background: var(--tile);
  cursor: grab;
  touch-action: pan-y;
  user-select: none;
  -webkit-user-select: none;
}

.dashboard-tile--dragged {
  z-index: 5;
  border-color: var(--tile-accent);
  box-shadow: 0 24px 40px -18px rgb(0 30 36 / 60%);
  cursor: grabbing;
}

.dashboard-tile-name {
  display: block;
  padding-right: 40px;
  overflow: hidden;
  color: var(--tile-soft);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.35;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.dashboard-tile-values {
  display: flex;
  gap: 16px;
  align-items: baseline;
}

.dashboard-tile-value {
  @include mixins.figure(30px);
}

.dashboard-tile-value--warning {
  color: var(--tile-warning);
}

.dashboard-tile-value--danger {
  color: var(--tile-danger);
}

.dashboard-tile-value--second {
  color: var(--tile-soft);
  font-size: 21px;
}

.dashboard-tile-grip {
  position: absolute;
  top: 4px;
  right: 4px;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  padding: 0;
  color: var(--tile-soft);
  cursor: grab;
  touch-action: none;
}

.dashboard-tile-grip-icon {
  width: 16px;
  fill: currentcolor;
}

.dashboard-tile-chart {
  position: absolute;
  inset: auto 0 0;
  width: 100%;
  height: 84px;
  color: var(--tile-accent);
}

.dashboard-tile-area {
  fill: currentcolor;
  opacity: 0.13;
}

.dashboard-tile-line {
  fill: none;
  stroke: currentcolor;
  stroke-width: 2.5;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}

.dashboard-tile-line--second {
  stroke: var(--tile-soft);
  stroke-dasharray: 2 5;
  stroke-linecap: round;
}

@media (max-width: variables.$narrow) {
  .dashboard-tile {
    height: 148px;
    padding: 11px 12px 0;
    border-radius: 14px;
  }

  .dashboard-tile-name {
    padding-right: 30px;
    font-size: 13px;
  }

  .dashboard-tile-value {
    font-size: 23px;
  }

  .dashboard-tile-value--second {
    font-size: 16px;
  }

  .dashboard-tile-chart {
    height: 66px;
  }
}
</style>
