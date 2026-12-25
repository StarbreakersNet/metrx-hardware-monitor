<script setup>
import StatsValue from "@/components/Stats/StatsValue.vue";

/** Une donnée : libellé, clé de la lib sur la même ligne, valeur à droite */
const props = defineProps({
  row: { type: Object, required: true },
  showKeys: { type: Boolean, default: true },
  showBar: { type: Boolean, default: false },
});
</script>

<template>
  <div class="stats-row">
    <span class="row-label">
      {{ props.row.label }}
      <span v-if="props.showKeys" class="mx-code">{{ props.row.key }}</span>
    </span>
    <stats-value :row="props.row" :show-bar="props.showBar" class="row-value" />
  </div>
</template>

<style lang="sass" scoped>
.stats-row
  display: flex
  align-items: center
  justify-content: space-between
  gap: 14px
  min-height: 36px
  padding: 5px 0
  border-top: 1px solid var(--mx-line)

.row-value
  flex-shrink: 0
  max-width: 60%

.row-label
  display: flex
  flex-wrap: wrap
  align-items: baseline
  gap: 0 9px
  min-width: 0

  .mx-code
    font-size: 11.5px
</style>
