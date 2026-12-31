<script setup>
import SButton from "@/components/c/sButton.vue";
import SFlex from "@/components/c/sFlex.vue";
import SPopover from "@/components/c/sPopover.vue";
import SRadioButton from "@/components/c/sRadioButton.vue";
import SRadioGroup from "@/components/c/sRadioGroup.vue";
import SText from "@/components/c/sText.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { TILE_MAX_ROWS } from "@/models/chartLayout";
import { computed } from "vue";
import { useI18n } from "vue-i18n";

/** Place que prend une tuile dans la grille de l'accueil, en colonnes et en rangées */
const size = defineModel("size", {
  type: Object,
  required: true,
});

const props = defineProps({
  maxColumns: {
    type: Number,
    required: true,
  },
});

const { t } = useI18n();

const axes = computed(() => [
  {
    key: "columns",
    label: t("charts.size.width"),
    // Une taille choisie dans une fenêtre plus large reste proposée
    count: Math.max(props.maxColumns, size.value.columns),
  },
  { key: "rows", label: t("charts.size.height"), count: TILE_MAX_ROWS },
]);
</script>

<template>
  <s-popover trigger="click">
    <template #trigger>
      <s-button :aria-label="t('charts.size.title')" size="small">
        <s-flex :size="6" :wrap="false" align="center">
          <app-icon name="dimensions" size="18" />
          <span class="size-label">{{ size.columns }} × {{ size.rows }}</span>
        </s-flex>
      </s-button>
    </template>
    <s-flex vertical>
      <s-flex v-for="axis in axes" :key="axis.key" align="center" justify="space-between">
        <s-text>{{ axis.label }}</s-text>
        <s-radio-group
          :aria-label="axis.label"
          :value="size[axis.key]"
          size="small"
          @update:value="size = { ...size, [axis.key]: $event }">
          <s-radio-button v-for="value in axis.count" :key="value" :value="value">
            {{ value }}
          </s-radio-button>
        </s-radio-group>
      </s-flex>
    </s-flex>
  </s-popover>
</template>

<style lang="sass" scoped>
// Tuiles basses et étroites du mode dashboard (voir ChartLine.vue)
@container tile (max-height: 91px) and (max-width: 170px)
  .size-label
    display: none
</style>
