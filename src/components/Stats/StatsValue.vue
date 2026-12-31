<script setup>
import SFlex from "@/components/c/sFlex.vue";
import SProgress from "@/components/c/sProgress.vue";
import STag from "@/components/c/sTag.vue";
import SText from "@/components/c/sText.vue";
import { useI18n } from "vue-i18n";

/** Valeur d'une ligne de la page Données : jauge éventuelle, valeur ou « Non remonté », note */
const props = defineProps({
  row: {
    type: Object,
    required: true,
  },
  // Affiche la jauge quand la ligne a un pourcentage
  showBar: {
    type: Boolean,
    default: false,
  },
});

const { t } = useI18n();
</script>

<template>
  <s-flex :size="4" align="end" vertical>
    <s-flex :wrap="false" align="center" class="value-line" justify="end">
      <s-progress
        v-if="props.showBar && props.row.percent !== undefined"
        :percentage="props.row.percent"
        :status="props.row.warn ? 'error' : 'default'"
        class="value-bar" />
      <s-tag v-if="props.row.missing" size="small">
        {{ t("stats.notReported") }}
      </s-tag>
      <s-text v-else class="value-text" strong>{{ props.row.value }}</s-text>
    </s-flex>
    <s-text v-if="props.row.note" class="value-note" type="info">{{ props.row.note }}</s-text>
  </s-flex>
</template>

<style lang="sass" scoped>
.value-line
  max-width: 100%

.value-bar
  width: 72px
  flex-shrink: 1000
  min-width: 0

.value-text
  font-variant-numeric: tabular-nums
  overflow-wrap: break-word
  text-align: right

.value-bar + .value-text
  white-space: nowrap

.value-note
  font-size: .8em
</style>
