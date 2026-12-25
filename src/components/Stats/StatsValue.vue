<script setup>
import PinMeter from "@/components/Identity/PinMeter.vue";
import { useI18n } from "vue-i18n";

/** Valeur d'une ligne de la page Données : jauge éventuelle, valeur ou « Non remonté », note */
const props = defineProps({
  row: { type: Object, required: true },
  // Affiche la jauge quand la ligne a un pourcentage
  showBar: { type: Boolean, default: false },
});

const { t } = useI18n();
</script>

<template>
  <span class="stats-value">
    <pin-meter
      v-if="props.showBar && props.row.percent !== undefined"
      :label="props.row.label"
      :color="props.row.warn ? 'var(--mx-danger)' : undefined"
      :percent="props.row.percent"
      class="value-bar" />
    <n-text v-if="props.row.missing" class="missing" depth="3">{{ t("stats.notReported") }}</n-text>
    <span v-else class="value-text">{{ props.row.value }}</span>
    <n-text v-if="props.row.note" class="value-note" type="info">{{ props.row.note }}</n-text>
  </span>
</template>

<style lang="sass" scoped>
.stats-value
  display: flex
  flex-wrap: wrap
  align-items: center
  justify-content: flex-end
  gap: 2px 14px
  min-width: 0

.value-bar
  width: 76px
  flex-shrink: 0

.value-text
  min-width: 0
  font-weight: 600
  font-variant-numeric: tabular-nums
  overflow-wrap: anywhere
  text-align: right

.missing
  font-size: 13px

.value-note
  flex-basis: 100%
  text-align: right
  font-size: 12px
</style>
