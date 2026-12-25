<script setup>
import AppMasonry from "@/components/AppMasonry.vue";
import SA from "@/components/c/sA.vue";
import SAvatar from "@/components/c/sAvatar.vue";
import SCard from "@/components/c/sCard.vue";
import SFlex from "@/components/c/sFlex.vue";
import SGrid from "@/components/c/sGrid.vue";
import SGridItem from "@/components/c/sGridItem.vue";
import SProgress from "@/components/c/sProgress.vue";
import STag from "@/components/c/sTag.vue";
import SText from "@/components/c/sText.vue";
import STooltip from "@/components/c/sTooltip.vue";
import StatsValue from "@/components/Stats/StatsValue.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useThemeVars } from "naive-ui";
import { useI18n } from "vue-i18n";

/** Vue détaillée : une carte par source de la lib, avec toutes ses valeurs */
const props = defineProps({
  sections: {
    type: Array,
    required: true,
  },
  showKeys: {
    type: Boolean,
    default: true,
  },
  // Pendant une recherche, seules les lignes trouvées sont montrées (pas les graphiques par cœur)
  searching: {
    type: Boolean,
    default: false,
  },
});

const { t } = useI18n();
const themeVars = useThemeVars();

function getBarStyle(bars, bar) {
  const hot = bars.warn !== undefined && bar.value >= bars.warn;

  return {
    height: Math.max(4, Math.round(bar.percent * 0.6)) + "px",
    background: hot ? themeVars.value.warningColor : themeVars.value.primaryColor,
  };
}
</script>

<template>
  <app-masonry :items="props.sections">
    <template #default="{ item: section }">
      <s-card class="section-card" size="small">
        <template #header>
          <s-flex :wrap="false" align="center" class="section-header">
            <s-avatar :size="36" class="section-icon">
              <app-icon :name="section.icon" />
            </s-avatar>
            <s-flex :size="0" align="start" vertical>
              <s-text strong>{{ section.title }}</s-text>
              <s-text class="section-meta" depth="3">
                <template v-if="props.showKeys">
                  <s-text code depth="3">{{ section.fn }}</s-text>
                  ·
                </template>
                {{ t("stats.valueCount", { count: section.rows.length }, section.rows.length) }}
              </s-text>
            </s-flex>
          </s-flex>
        </template>
        <template #header-extra>
          <s-a :href="section.doc" target="_blank">{{ t("stats.documentation") }}</s-a>
        </template>

        <s-flex size="large" vertical>
          <s-card v-if="!props.searching" :bordered="false" embedded size="small">
            <s-flex :size="6" vertical>
              <s-flex align="baseline" justify="space-between">
                <s-text v-if="section.figure.value" class="mx-figure figure-value">
                  {{ section.figure.value }}
                </s-text>
                <s-tag v-else>{{ t("stats.notReported") }}</s-tag>
                <s-tag v-if="section.figure.note" size="small" type="warning">
                  {{ section.figure.note }}
                </s-tag>
              </s-flex>
              <s-text v-if="section.figure.details" depth="3">{{ section.figure.details }}</s-text>
              <s-progress
                v-if="section.figure.percent !== undefined"
                :percentage="section.figure.percent"
                :status="section.figure.percent >= 90 ? 'error' : 'default'" />
            </s-flex>
          </s-card>

          <s-flex v-if="section.bars && !props.searching" :size="6" vertical>
            <s-text class="bars-title" depth="3">{{ section.bars.title }}</s-text>
            <div class="bars" role="img" :aria-label="section.bars.title">
              <s-tooltip v-for="bar in section.bars.values" :key="bar.index">
                <template #trigger>
                  <div :style="getBarStyle(section.bars, bar)" class="bar" />
                </template>
                {{ t("stats.barTooltip", { index: bar.index, value: bar.label }) }}
              </s-tooltip>
            </div>
            <s-flex class="bars-legend" justify="space-between">
              <s-text depth="3">{{ t("stats.barIndex", { index: 0 }) }}</s-text>
              <s-text depth="3">
                {{ t("stats.barIndex", { index: section.bars.values.length - 1 }) }}
              </s-text>
            </s-flex>
          </s-flex>

          <s-grid :x-gap="24" cols="1 440:2" responsive="self">
            <s-grid-item v-for="row in section.rows" :key="row.id">
              <s-flex :wrap="false" class="row" justify="space-between">
                <s-flex :size="0" align="start" class="row-label" vertical>
                  <span>{{ row.label }}</span>
                  <s-text v-if="props.showKeys" class="row-key" code depth="3">
                    {{ row.key }}
                  </s-text>
                </s-flex>
                <stats-value :row="row" class="row-value" />
              </s-flex>
            </s-grid-item>
          </s-grid>
        </s-flex>
      </s-card>
    </template>
  </app-masonry>
</template>

<style lang="sass" scoped>
// Le titre passe à la ligne ; le lien « Documentation » garde sa largeur
.section-card
  :deep(.n-card-header)
    column-gap: 1em

  :deep(.n-card-header__main)
    min-width: 0

  :deep(.n-card-header__extra)
    flex-shrink: 0

.section-header
  min-width: 0

.section-icon
  flex-shrink: 0

.section-meta,
.row-key
  font-size: .8em
  overflow-wrap: anywhere

.figure-value
  font-size: 1.6em
  line-height: 1.2

.bars-title
  font-size: .75em
  font-weight: 600
  text-transform: uppercase
  letter-spacing: .04em

.bars
  display: flex
  align-items: flex-end
  gap: 3px
  height: 64px
  border-bottom: 1px solid var(--n-border-color, rgba(128, 128, 128, .3))

  .bar
    flex: 1
    min-width: 3px
    border-radius: 3px 3px 0 0

.bars-legend
  font-size: .75em

.row
  padding: .55em 0
  border-top: 1px solid rgba(128, 128, 128, .18)

.row-label
  min-width: 0

.row-value
  flex-shrink: 0
  max-width: 60%
</style>
