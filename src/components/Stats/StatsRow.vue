<script setup>
import SFlex from "@/components/c/sFlex.vue";
import SText from "@/components/c/sText.vue";
import StatsValue from "@/components/Stats/StatsValue.vue";

/** Une donnée sur une ligne : libellé, clé de la lib, valeur */
const props = defineProps({
  row: {
    type: Object,
    required: true,
  },
  showKey: {
    type: Boolean,
    default: true,
  },
  showBar: {
    type: Boolean,
    default: false,
  },
});
</script>

<template>
  <s-flex :size="8" :wrap="false" align="center" class="stats-row">
    <span class="row-label">{{ props.row.label }}</span>
    <s-text v-if="props.showKey" :title="props.row.key" class="row-key" code depth="3">
      {{ props.row.key }}
    </s-text>
    <stats-value :row="props.row" :show-bar="props.showBar" class="row-value" />
  </s-flex>
</template>

<style lang="sass" scoped>
.stats-row
  min-height: 32px
  padding: 4px 0
  box-sizing: border-box
  border-top: 1px solid rgba(128, 128, 128, .18)

.row-label
  flex-shrink: 0
  max-width: 55%

// La clé se coupe plutôt que de passer à la ligne : la hauteur ne bouge pas avec les valeurs
.row-key
  flex: 0 1000 auto
  min-width: 3em
  overflow: hidden
  font-size: .75em
  text-overflow: ellipsis
  white-space: nowrap

.row-value
  min-width: 0
  margin-left: auto
</style>
