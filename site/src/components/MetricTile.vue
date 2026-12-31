<script setup lang="ts">
import { IconAccessPoint, IconAccessPointOff } from "@tabler/icons-vue";
import { computed } from "vue";
import { useReadingFormat } from "@/composables/useReadingFormat";
import { useSite } from "@/composables/useSite";
import { CURVE_HEIGHT, type Curve } from "@/utils/dashboard/curve";
import { TILE_ICONS } from "@/utils/dashboard/icons";
import { levelOf, SAMPLES, type TileKey } from "@/utils/dashboard/samples";

const PIN_COUNT = 7;
const GRID_LINES = [0.25, 0.5, 0.75].map(part => part * CURVE_HEIGHT);

const { series, part, metric, machine } = defineProps<{
  series: { key: TileKey; value: number; curve: Curve }[];
  part?: string;
  metric: string;
  machine?: { color: string; isOnline: boolean };
}>();

const { text } = useSite();
const { formatValue, unitOf } = useReadingFormat();

const isSilent = computed(() => machine?.isOnline === false);
const icon = computed(() => TILE_ICONS[series[0].key].metric);
const tags = computed(() =>
  series.map(({ key, value }) => ({
    key,
    icon: TILE_ICONS[key].part,
    value: isSilent.value ? "—" : formatValue(key, value),
    unit: isSilent.value ? "" : unitOf(key),
    level: isSilent.value ? "normal" : levelOf(key, value),
  }))
);
const stats = computed(() => {
  const [{ key }] = series;
  const curves = series.map(({ curve }) => curve);
  const average = curves.reduce((sum, curve) => sum + curve.average, 0) / curves.length;
  return [
    { name: text.stats.min, value: Math.min(...curves.map(curve => curve.min)) },
    { name: text.stats.average, value: average },
    { name: text.stats.max, value: Math.max(...curves.map(curve => curve.max)) },
  ].map(stat => ({ ...stat, value: formatValue(key, stat.value) }));
});

function pinLevel({ key, value, curve }: (typeof series)[number], pin: number) {
  const lit = isSilent.value ? 0 : Math.max(1, Math.round(curve.ratio * PIN_COUNT));
  if (pin > lit) {
    return "off";
  }
  return levelOf(key, pin === lit ? value : ((pin - 0.5) / PIN_COUNT) * SAMPLES[key].max);
}
</script>

<template>
  <div class="metric-tile">
    <div class="metric-tile-content">
      <div class="metric-tile-header">
        <span class="metric-tile-title">
          <component :is="icon" class="metric-tile-icon" />
          <span class="metric-tile-name">
            <b v-if="part" class="metric-tile-part">{{ part }}</b>
            {{ metric }}
          </span>
          <component
            :is="machine.isOnline ? IconAccessPoint : IconAccessPointOff"
            v-if="machine"
            class="metric-tile-machine"
            :style="{ color: machine.color }" />
        </span>
        <span class="metric-tile-tags">
          <span
            v-for="(tag, index) in tags"
            :key="tag.key"
            class="metric-tile-tag"
            :class="[`metric-tile-tag--${tag.level}`, { 'metric-tile-tag--second': index }]">
            <component :is="tag.icon" class="metric-tile-tag-icon" />
            <b class="metric-tile-value" v-text="tag.value"></b>
            <small v-if="tag.unit" class="metric-tile-unit">{{ tag.unit }}</small>
          </span>
        </span>
      </div>
      <div class="metric-tile-body" aria-hidden="true">
        <svg
          class="metric-tile-chart"
          :viewBox="`0 0 100 ${CURVE_HEIGHT}`"
          preserveAspectRatio="none">
          <path v-for="y in GRID_LINES" :key="y" class="metric-tile-grid-line" :d="`M0 ${y}H100`" />
          <g
            v-for="({ key, curve }, index) in series"
            :key="key"
            :class="{ 'metric-tile-curve--second': index }">
            <path class="metric-tile-area" :d="`${curve.path}V${CURVE_HEIGHT}H0z`" />
            <path class="metric-tile-line" :d="curve.path" />
          </g>
        </svg>
        <span
          v-for="(serie, index) in series"
          :key="serie.key"
          class="metric-tile-pins"
          :class="{ 'metric-tile-pins--second': index }">
          <i
            v-for="pin in PIN_COUNT"
            :key="pin"
            class="metric-tile-pin"
            :class="`metric-tile-pin--${pinLevel(serie, pin)}`" />
        </span>
      </div>
      <div class="metric-tile-stats" aria-hidden="true">
        <span v-for="stat in stats" :key="stat.name" class="metric-tile-stat">
          {{ stat.name }}
          <b v-text="stat.value"></b>
        </span>
      </div>
      <slot />
    </div>
  </div>
</template>

<style lang="scss" scoped>
@use "@/assets/variables";

.metric-tile {
  position: relative;
  container-type: size;
  height: var(--tile-height, 190px);
  overflow: hidden;
  border: 1px solid var(--tile-line);
  border-radius: 14px;
  background: var(--tile);
  font-family: variables.$text-font;
}

.metric-tile-content {
  display: flex;
  flex-direction: column;
  gap: 10px;
  height: 100%;
  padding: 12px 14px;
}

.metric-tile-header {
  display: flex;
  flex: none;
  flex-wrap: wrap;
  gap: 6px 8px;
  align-items: center;
  min-height: 32px;
  color: var(--tile-soft);
  font-size: 14px;
  line-height: 1.3;
}

.metric-tile-title {
  display: flex;
  gap: 8px;
  align-items: center;
  min-width: 0;
}

.metric-tile-icon,
.metric-tile-machine {
  flex: none;
  width: 18px;
  height: 18px;
}

.metric-tile-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.metric-tile-part {
  color: var(--tile-text);
  font-weight: 600;
}

.metric-tile-tags {
  display: flex;
  gap: 6px;
  margin-left: auto;
}

.metric-tile-tag {
  --tag: var(--tile-accent);
  --tag-text: var(--tile-text);

  display: inline-flex;
  gap: 5px;
  align-items: center;
  height: 32px;
  padding: 0 9px;
  border-radius: 7px;
  background: color-mix(in srgb, var(--tag) 15%, transparent);
  color: var(--tag-text);
  white-space: nowrap;
  transition:
    background 0.3s,
    color 0.3s;
}

.metric-tile-tag--second {
  --tag: var(--tile-second);
}

.metric-tile-tag--warning {
  --tag: var(--tile-warning);
  --tag-text: var(--tile-warning);
}

.metric-tile-tag--danger {
  --tag: var(--tile-danger);
  --tag-text: var(--tile-danger);
}

.metric-tile-tag-icon {
  width: 17px;
  height: 17px;
  color: var(--tag);
}

.metric-tile-value {
  font: 700 21px/1 variables.$title-font;
  letter-spacing: -0.02em;
}

.metric-tile-unit {
  font-size: 12px;
  font-weight: 500;
}

.metric-tile-body {
  display: flex;
  flex: 1;
  gap: 5px;
  min-height: 0;
}

.metric-tile-chart {
  flex: 1;
  width: 0;
  height: 100%;
}

.metric-tile-grid-line {
  stroke: var(--tile-line);
  vector-effect: non-scaling-stroke;
}

.metric-tile-area {
  fill: var(--tile-accent);
  opacity: 0.14;
}

.metric-tile-line {
  fill: none;
  stroke: var(--tile-accent);
  stroke-width: 2.2;
  stroke-linejoin: round;
  vector-effect: non-scaling-stroke;
}

.metric-tile-curve--second {
  .metric-tile-area {
    fill: var(--tile-second);
  }

  .metric-tile-line {
    stroke: var(--tile-second);
  }
}

.metric-tile-pins {
  --pin: var(--tile-accent);

  display: flex;
  flex: none;
  flex-direction: column-reverse;
  gap: 3px;
  width: 11px;
}

.metric-tile-pins--second {
  --pin: var(--tile-second);
}

.metric-tile-pin {
  flex: 1;
  border-radius: 2px;
  background: var(--pin);
  transition: background 0.2s;
}

.metric-tile-pin--warning {
  background: var(--tile-warning);
}

.metric-tile-pin--danger {
  background: var(--tile-danger);
}

.metric-tile-pin--off {
  background: var(--tile-line);
}

.metric-tile-stats {
  display: flex;
  flex: none;
  gap: 6px;
  height: 24px;
}

.metric-tile-stat {
  display: inline-flex;
  gap: 5px;
  align-items: center;
  padding: 0 8px;
  border-radius: 6px;
  background: color-mix(in srgb, var(--tile-soft) 14%, transparent);
  color: var(--tile-soft);
  font-size: 12px;
  white-space: nowrap;

  b {
    color: var(--tile-text);
    font-weight: 500;
  }
}

@container (max-height: 165px) {
  .metric-tile-stats {
    display: none;
  }
}

@container (max-width: 300px) {
  .metric-tile-header,
  .metric-tile-title {
    column-gap: 5px;
    font-size: 13px;
  }

  .metric-tile-tag {
    padding: 0 7px;
  }

  .metric-tile-stat:nth-child(2) {
    display: none;
  }
}

@container (max-width: 235px) {
  .metric-tile-content {
    gap: 8px;
    padding: 10px;
  }

  .metric-tile-tags {
    width: 100%;
    margin-left: 0;
  }

  .metric-tile-tag {
    height: 28px;
    padding: 0 7px;
  }

  .metric-tile-value {
    font-size: 18px;
  }

  .metric-tile-stat {
    display: none;
  }
}

@container (max-width: 170px) {
  .metric-tile-icon {
    display: none;
  }
}
</style>
