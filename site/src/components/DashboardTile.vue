<script setup lang="ts">
import { IconArrowsHorizontal, IconGripVertical } from "@tabler/icons-vue";
import { computed } from "vue";
import MetricTile from "@/components/MetricTile.vue";
import { useSite } from "@/composables/useSite";
import { sampleAt, sampleCurve, type TileKey } from "@/utils/dashboard/samples";

const { tile, time, isMerged, isWide, isDragged } = defineProps<{
  tile: TileKey;
  time: number;
  /** Montre aussi la mémoire vidéo */
  isMerged: boolean;
  isWide: boolean;
  isDragged: boolean;
}>();

const emit = defineEmits<{ resize: [] }>();

const { text } = useSite();

const label = computed(() => {
  const { part, metric } = text.dashboard.tiles[tile];
  return isMerged ? { metric: text.dashboard.merged } : { part, metric };
});
const name = computed(() => [label.value.part, label.value.metric].filter(Boolean).join(" "));
const keys = computed<TileKey[]>(() => (isMerged ? ["memory", "videoMemory"] : [tile]));
const series = computed(() =>
  keys.value.map(key => ({
    key,
    value: sampleAt(key, time),
    curve: sampleCurve(key, time),
  }))
);

function labelOf(action: string) {
  return action.replace("{name}", name.value);
}
</script>

<template>
  <metric-tile
    class="dashboard-tile"
    :class="{ 'dashboard-tile--dragged': isDragged }"
    :data-tile="tile"
    :series="series"
    v-bind="label">
    <span class="dashboard-tile-controls">
      <button
        type="button"
        class="dashboard-tile-control dashboard-tile-control--size"
        :aria-label="labelOf(isWide ? text.dashboard.shrink : text.dashboard.enlarge)"
        @click="emit('resize')">
        <icon-arrows-horizontal class="dashboard-tile-control-icon" />
      </button>
      <button
        type="button"
        class="dashboard-tile-control dashboard-tile-control--grip"
        data-grip
        :aria-label="labelOf(text.dashboard.move)">
        <icon-grip-vertical class="dashboard-tile-control-icon" />
      </button>
    </span>
  </metric-tile>
</template>

<style lang="scss" scoped>
@use "@/assets/variables";

.dashboard-tile {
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

.dashboard-tile-controls {
  position: absolute;
  right: 6px;
  bottom: 4px;
  display: flex;
  border-radius: 9px;
  background: var(--tile);
}

@media (hover: hover) {
  @container (max-height: 165px) {
    .dashboard-tile-controls {
      opacity: 0;
      transition: opacity 0.2s;
    }

    .dashboard-tile:hover .dashboard-tile-controls,
    .dashboard-tile-controls:focus-within {
      opacity: 1;
    }
  }
}

.dashboard-tile-control {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  padding: 0;
  border-radius: 9px;
  color: var(--tile-soft);
  transition:
    background 0.2s,
    color 0.2s;

  @media (hover: hover) {
    &:hover {
      background: color-mix(in srgb, var(--tile-accent) 15%, transparent);
      color: var(--tile-accent);
    }
  }

  @media (pointer: coarse) {
    width: 44px;
    height: 40px;
  }
}

.dashboard-tile-control--grip {
  cursor: grab;
  touch-action: none;
}

.dashboard-tile-control-icon {
  width: 18px;
  height: 18px;
}
</style>
