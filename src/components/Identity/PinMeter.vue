<script setup>
/** Jauge en broches, comme celles des graphiques. Sans seuil, elle garde une seule couleur */
import { computed } from "vue";

const props = defineProps({
  percent: { type: Number, default: 0 },
  count: { type: Number, default: 10 },
  warning: { type: Number, default: Infinity },
  danger: { type: Number, default: Infinity },
  color: { type: String, default: null },
  height: { type: Number, default: 10 },
  label: { type: String, default: undefined },
});

const pins = computed(() => {
  const value = Math.max(0, Math.min(100, props.percent));
  const lit = value > 0 ? Math.max(1, Math.round((value / 100) * props.count)) : 0;

  return Array.from({ length: props.count }, (_, index) => {
    const position = ((index + 0.5) / props.count) * 100;

    if (index >= lit) {
      return "off";
    }
    return position >= props.danger ? "danger" : position >= props.warning ? "warning" : "on";
  });
});
</script>

<template>
  <div
    :aria-label="props.label"
    :aria-valuenow="Math.round(props.percent)"
    :style="{
      '--pin-color': props.color ?? 'var(--mx-brand)',
      '--pin-height': props.height + 'px',
    }"
    aria-valuemax="100"
    aria-valuemin="0"
    class="pin-meter"
    role="meter">
    <span v-for="(state, index) in pins" :key="index" :class="state" />
  </div>
</template>

<style lang="sass" scoped>
.pin-meter
  display: flex
  gap: 3px
  min-width: 0

  span
    flex: 1 1 0
    min-width: 2px
    height: var(--pin-height)
    border-radius: 2px
    background: var(--mx-line)
    transition: background .3s

    &.on
      background: var(--pin-color)

    &.warning
      background: var(--mx-warning)

    &.danger
      background: var(--mx-danger)
</style>
