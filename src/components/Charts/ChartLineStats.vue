<script setup>
import { getCommonScale, getValueUnit } from "@/appUtils";
import { UNITS } from "@/models/units";
import AppSkeletonInput from "@/components/AppSkeletonInput.vue";
import SFlex from "@/components/c/sFlex.vue";
import SNumberAnimation from "@/components/c/sNumberAnimation.vue";
import STag from "@/components/c/sTag.vue";
import STooltip from "@/components/c/sTooltip.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useUserStore } from "@/stores/user";
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

const { settings } = useUserStore();
const { t, locale } = useI18n();

const props = defineProps({
  chartId: {
    type: String,
    required: true,
  },
  // Une entrée par série : { id, name, icon, value, color }
  lastValueCollection: {
    type: Array,
    required: true,
  },
  unit: {
    type: String,
    default: undefined,
  },
  precision: {
    type: Number,
    default: 1,
  },
  animationDuration: {
    type: Number,
    default: 1000,
  },
  editMode: {
    type: Boolean,
    default: false,
  },
});

const chartConfigValues = computed(() => {
  const chartConfig = settings.chartsSettings.find(chart => chart.id === props.chartId);
  return chartConfig ?? settings.chartsDefault;
});

/**
 * Statistiques calculées sur les valeurs brutes (octets, hertz…), puis affichées sur un multiple
 * commun avec leur unité : comparer des nombres déjà mis à l'échelle mélangeait les ordres de
 * grandeur (900 MHz contre 4,4 GHz donnait un minimum de 4,4).
 */
function getStats(values) {
  return {
    min: Math.min(...values),
    max: Math.max(...values),
    average: values.reduce((sum, value) => sum + value, 0) / values.length,
  };
}

const MAX_VALUES = 60;
const seriesValues = ref({});
const previous = ref({ min: 0, max: 0, average: 0 });
const current = ref({ min: 0, max: 0, average: 0 });

watch(
  () => props.lastValueCollection,
  newCollection => {
    newCollection.forEach(item => {
      // Valeur non remontée (tuile « Non disponible ») : ignorée, pas comptée comme 0
      if (!Number.isFinite(item.value)) {
        return;
      }

      const values = (seriesValues.value[item.id] ??= []);

      values.push(item.value);
      if (values.length > MAX_VALUES) {
        values.shift();
      }
    });

    // Toutes les séries d'un graphique fusionné ensemble, sans celles qui en ont été retirées
    const allValues = newCollection.flatMap(({ id }) => seriesValues.value[id] ?? []);

    if (!allValues.length) {
      return;
    }

    previous.value = current.value;
    current.value = getStats(allValues);
  },
  { immediate: true, deep: true }
);

const scale = computed(() =>
  getCommonScale(Math.max(Math.abs(current.value.min), Math.abs(current.value.max)), props.unit)
);

/**
 * L'unité est déjà à côté de la valeur actuelle : on ne la répète que si les statistiques
 * sont sur un autre multiple (4,4 GHz au maximum pour 900 MHz actuellement), pour qu'un nombre
 * seul ne soit jamais ambigu.
 */
const showUnit = computed(() => {
  const currentUnits = props.lastValueCollection
    .filter(item => Number.isFinite(item.value))
    .map(item => getValueUnit(item.value, props.unit));

  return !currentUnits.length || currentUnits.some(unit => unit !== scale.value.symbol);
});

/** Ordre d'affichage : minimum, moyenne, maximum */
const stats = computed(() =>
  [
    { key: "min", visible: chartConfigValues.value.showMinMax },
    { key: "average", visible: chartConfigValues.value.showAverage },
    { key: "max", visible: chartConfigValues.value.showMinMax },
  ]
    .filter(stat => stat.visible)
    .map(({ key }) => ({
      key,
      from: previous.value[key] / scale.value.divisor,
      to: current.value[key] / scale.value.divisor,
    }))
);

// Les mégahertz se lisent sans décimales, les gigahertz non
const displayPrecision = computed(() => {
  if (props.unit === UNITS.HERTZ) {
    return scale.value.divisor < 1e9 ? 0 : 2;
  }
  return props.precision;
});

const isMerged = computed(() => props.lastValueCollection.length > 1);

/** Détail par série d'un graphique fusionné, dans la bulle */
const seriesStats = computed(() =>
  props.lastValueCollection
    .filter(({ id }) => seriesValues.value[id]?.length)
    .map(serie => ({ ...serie, stats: getStats(seriesValues.value[serie.id]) }))
);

function formatStat(value) {
  const number = (value / scale.value.divisor).toLocaleString(locale.value, {
    minimumFractionDigits: displayPrecision.value,
    maximumFractionDigits: displayPrecision.value,
  });

  return `${number}\u00a0${scale.value.symbol}`;
}
</script>

<template>
  <transition-group class="stats" name="insert" tag="div">
    <div v-for="stat in stats" :key="stat.key">
      <s-tooltip :disabled="!isMerged || editMode" placement="top-start">
        <template #trigger>
          <s-tag size="small">
            <s-flex :size="6" :wrap="false">
              <span class="stat-label">{{ t(`charts.stats.${stat.key}`) }}</span>
              <app-skeleton-input :show="editMode">
                <span class="stat-value">
                  <s-number-animation
                    :duration="animationDuration"
                    :from="stat.from"
                    :precision="displayPrecision"
                    :to="stat.to" />
                  <template v-if="showUnit">&nbsp;{{ scale.symbol }}</template>
                </span>
              </app-skeleton-input>
            </s-flex>
          </s-tag>
        </template>
        <dl class="series">
          <s-flex
            v-for="serie in seriesStats"
            :key="serie.id"
            :size="[20, 6]"
            :wrap="false"
            align="center"
            justify="space-between">
            <dt>
              <s-flex :size="6" :wrap="false" align="center">
                <app-icon :color="serie.color" :name="serie.icon" size="16" />
                {{ serie.name }}
              </s-flex>
            </dt>
            <dd>{{ formatStat(serie.stats[stat.key]) }}</dd>
          </s-flex>
        </dl>
      </s-tooltip>
    </div>
  </transition-group>
</template>

<style lang="sass" scoped>
.stats
  display: flex
  flex-wrap: wrap
  gap: 5px

.stat-label
  color: var(--mx-muted)

.stat-value
  white-space: nowrap
  font-variant-numeric: tabular-nums

.series
  margin: 0

  dd
    margin: 0
    font-variant-numeric: tabular-nums
</style>
