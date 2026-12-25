<script setup>
import { getCommonScale, getValueUnit } from "@/appUtils";
import { UNITS } from "@/models/units";
import AppSkeletonInput from "@/components/AppSkeletonInput.vue";
import { useUserStore } from "@/stores/user";
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

const { settings } = useUserStore();
const { t } = useI18n();

const props = defineProps({
  chartId: {
    type: String,
    required: true,
  },
  // Une entrée par série : { description, name, value, color }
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
const MAX_VALUES = 60;
const seriesValues = ref({});
// Par série : dans un graphique fusionné, la RAM et la VRAM ont chacune leur minimum
const previous = ref({});
const current = ref({});

watch(
  () => props.lastValueCollection,
  newCollection => {
    newCollection.forEach(item => {
      // Valeur non remontée (tuile « Non disponible ») : ignorée, pas comptée comme 0
      if (!Number.isFinite(item.value)) {
        return;
      }

      const values = (seriesValues.value[item.description] ??= []);

      values.push(item.value);
      if (values.length > MAX_VALUES) {
        values.shift();
      }
    });

    previous.value = current.value;
    current.value = Object.fromEntries(
      Object.entries(seriesValues.value).map(([description, values]) => [
        description,
        {
          min: Math.min(...values),
          max: Math.max(...values),
          average: values.reduce((sum, value) => sum + value, 0) / values.length,
        },
      ])
    );
  },
  { immediate: true, deep: true }
);

const scale = computed(() =>
  getCommonScale(
    Math.max(0, ...Object.values(current.value).map(serie => Math.abs(serie.max))),
    props.unit
  )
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

const isMerged = computed(() => props.lastValueCollection.length > 1);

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
      series: props.lastValueCollection
        .filter(({ description }) => current.value[description])
        .map(({ description, name, color }) => ({
          name,
          color,
          from: (previous.value[description]?.[key] ?? 0) / scale.value.divisor,
          to: current.value[description][key] / scale.value.divisor,
        })),
    }))
);

// Les mégahertz se lisent sans décimales, les gigahertz non
const displayPrecision = computed(() => {
  if (props.unit === UNITS.HERTZ) {
    return scale.value.divisor < 1e9 ? 0 : 2;
  }
  return props.precision;
});
</script>

<template>
  <transition-group :class="{ 'is-merged': isMerged }" class="stats" name="insert" tag="dl">
    <div v-for="stat in stats" :key="stat.key" class="stat">
      <dt>{{ t(`charts.stats.${stat.key}`) }}</dt>
      <dd v-for="serie in stat.series" :key="serie.name" :title="serie.name">
        <i v-if="isMerged" :style="{ background: serie.color }" />
        <app-skeleton-input :show="editMode" round>
          <span class="stat-value">
            <n-number-animation
              :duration="animationDuration"
              :from="serie.from"
              :precision="displayPrecision"
              :to="serie.to" />
            <template v-if="showUnit">&nbsp;{{ scale.symbol }}</template>
          </span>
        </app-skeleton-input>
      </dd>
    </div>
  </transition-group>
</template>

<style lang="sass" scoped>
.stats
  display: flex
  flex-wrap: wrap
  gap: 0 16px
  margin: 0
  font-size: 13px

  &.is-merged
    column-gap: 10px
    font-size: 12.5px

.stat
  display: flex
  gap: 5px

  dt
    color: var(--mx-muted)

  dd
    display: flex
    align-items: center
    gap: 3px
    margin: 0

    & + dd
      margin-left: 2px

    i
      width: 3px
      height: 10px
      border-radius: 1px

.stat-value
  white-space: nowrap
  font-variant-numeric: tabular-nums
</style>
