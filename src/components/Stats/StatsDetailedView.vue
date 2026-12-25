<script setup>
import AppMasonry from "@/components/AppMasonry.vue";
import PinMeter from "@/components/Identity/PinMeter.vue";
import StatsCardHeader from "@/components/Stats/StatsCardHeader.vue";
import StatsRow from "@/components/Stats/StatsRow.vue";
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

function isHot(bars, bar) {
  return bars.warn !== undefined && bar.value >= bars.warn;
}
</script>

<template>
  <app-masonry :gap="12" :items="props.sections" :min-column-width="380">
    <template #default="{ item: section }">
      <n-card class="section-card" size="small">
        <template #header>
          <stats-card-header :icon="section.icon" :title="section.title">
            <span v-if="props.showKeys" class="mx-code">{{ section.fn }} ·</span>
            {{ t("stats.valueCount", { count: section.rows.length }, section.rows.length) }}
          </stats-card-header>
        </template>
        <template #header-extra>
          <n-a :href="section.doc" class="doc" target="_blank">{{ t("stats.documentation") }}</n-a>
        </template>

        <div v-if="!props.searching" class="figure">
          <span v-if="section.figure.value" class="mx-figure figure-value">
            {{ section.figure.value }}
          </span>
          <n-text v-else depth="3">{{ t("stats.notReported") }}</n-text>
          <n-text v-if="section.figure.details" depth="3">{{ section.figure.details }}</n-text>
          <n-tag
            v-if="section.figure.note"
            :bordered="false"
            class="figure-note"
            size="small"
            type="warning">
            {{ section.figure.note }}
          </n-tag>
          <pin-meter
            v-if="section.figure.percent !== undefined"
            :color="section.figure.percent >= 90 ? 'var(--mx-danger)' : undefined"
            :count="32"
            :height="12"
            :label="section.title"
            :percent="section.figure.percent" />
        </div>

        <div v-if="section.bars && !props.searching" class="cores">
          <span>{{ section.bars.title }}</span>
          <div :aria-label="section.bars.title" class="bars" role="img">
            <n-tooltip v-for="bar in section.bars.values" :key="bar.index">
              <template #trigger>
                <div class="bar">
                  <i
                    :class="{ hot: isHot(section.bars, bar) }"
                    :style="{ height: Math.max(5, bar.percent) + '%' }" />
                </div>
              </template>
              {{ t("stats.barTooltip", { index: bar.index, value: bar.label }) }}
            </n-tooltip>
          </div>
          <div class="bars-legend">
            <span>{{ t("stats.barIndex", { index: 0 }) }}</span>
            <span>{{ t("stats.barIndex", { index: section.bars.values.length - 1 }) }}</span>
          </div>
        </div>

        <div class="rows">
          <stats-row
            v-for="row in section.rows"
            :key="row.id"
            :row="row"
            :show-keys="props.showKeys" />
        </div>
      </n-card>
    </template>
  </app-masonry>
</template>

<style lang="sass" scoped>
.section-card
  :deep(.n-card-header)
    align-items: flex-start
    column-gap: 12px

  :deep(.n-card-header__main)
    min-width: 0

  :deep(.n-card-header__extra)
    flex-shrink: 0

.doc
  font-size: 13px
  line-height: 1.8

.figure
  display: flex
  flex-direction: column
  gap: 5px
  margin-bottom: 14px

  .pin-meter
    margin-top: 5px

.figure-value
  font-size: 26px
  line-height: 1.15

.cores
  margin-bottom: 14px

  > span
    font-size: 13px
    color: var(--mx-muted)

.bars
  display: flex
  gap: 4px
  height: 56px
  margin-top: 6px

.bar
  display: flex
  flex: 1
  align-items: flex-end
  min-width: 3px
  border-radius: 3px
  background: var(--mx-line)
  overflow: hidden

  i
    width: 100%
    border-radius: 3px
    background: var(--mx-brand)
    transition: height .5s

    &.hot
      background: var(--mx-warning)

.bars-legend
  display: flex
  justify-content: space-between
  margin-top: 4px
  font-size: 12px
  color: var(--mx-muted)

.figure-note
  align-self: flex-start

// Deux colonnes de valeurs quand la carte est assez large
.rows
  display: grid
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr))
  column-gap: 24px
</style>
