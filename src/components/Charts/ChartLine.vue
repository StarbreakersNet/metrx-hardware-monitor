<script setup>
import { BYTES_BASE, formatValue, getCommonScale, withOpacity } from "@/appUtils";
import { UNITS } from "@/models/units";
import { continuousRefresh, registerTooltipCustoms } from "@/components/Charts/ChartJsCustoms";
import ChartLineLastValue from "@/components/Charts/ChartLineLastValue.vue";
import ChartLineStats from "@/components/Charts/ChartLineStats.vue";
import ChartLineTools from "@/components/Charts/ChartLineTools.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useChartTheme } from "@/composables/chartJsThemeBuilder";
import { useUserStore } from "@/stores/user";
import {
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  TimeScale,
  Title,
  Tooltip,
} from "chart.js";
import "chartjs-adapter-date-fns";
import Annotation from "chartjs-plugin-annotation";
import { useCrosshairPlugin } from "@/components/Charts/ChartJsCrosshair";
import _ from "lodash";
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import { Line } from "vue-chartjs";
import { useI18n } from "vue-i18n";

const { crosshairPlugin } = useCrosshairPlugin();

registerTooltipCustoms();
ChartJS.register(
  Title,
  Tooltip,
  LineElement,
  PointElement,
  TimeScale,
  LinearScale,
  Annotation,
  Filler,
  crosshairPlugin,
  continuousRefresh
);

const chartRef = ref(null);
const chartTools = ref(null);

const chartTheme = useChartTheme();
const user = useUserStore();
const { t, locale } = useI18n();
const props = defineProps({
  // Identifiant stable du graphique (indépendant de la langue du titre)
  chartKey: {
    type: String,
    default: null,
  },
  data: {
    type: [Number, Array],
    default: null,
  },
  mergedGraphs: {
    type: Array,
    default: null,
  },
  title: {
    type: String,
    default: "Dynamic Data & Time Axis",
  },
  description: {
    type: [String, Array],
    default: null,
  },
  icon: {
    type: [String, Array],
    default: null,
  },
  min: {
    type: [Number, Array],
    default: null,
  },
  max: {
    type: [Number, Array],
    default: null,
  },
  unit: {
    type: String,
  },
  bufferSize: {
    type: Number,
    default: 1,
  },
  editMode: {
    type: Boolean,
    default: false,
  },
  // La machine ne remonte pas la valeur : tuile « Non disponible », sans courbe ni faux zéro
  available: {
    type: Boolean,
    default: true,
  },
});

const emit = defineEmits(["editOrders", "hide"]);

const chartId = computed(() => {
  if (props.chartKey) {
    return props.chartKey;
  } else if (props.description == null) {
    return props.title.toLowerCase();
  } else if (props.title) {
    return props.title.toLowerCase() + "#" + props.description?.toLowerCase();
  } else {
    return "#undefined#";
  }
});
const chartConfig = computed(() => {
  return user.settings.chartsSettings.find(config => config.id === chartId.value) || null;
});
const isChartVisible = computed(() => {
  return chartConfig.value?.showGraph ?? user.settings.chartsDefault.showGraph;
});

const rawChartData = {};

function initChartData() {
  Object.keys(rawChartData).forEach(key => {
    delete rawChartData[key];
  });

  rawChartData[props.description] = [];

  if (props.mergedGraphs) {
    props.mergedGraphs.forEach(metric => {
      rawChartData[metric.description] = [];
    });
  }
}

const showTools = ref(false);
const numberAnimationDuration = computed(() => {
  return user.settings.nodeFrequency;
});
const lineChartData = ref({
  datasets: [],
});
const lastValuesCollection = computed(() => {
  const values = [];

  if (Array.isArray(props.data)) {
    props.data.forEach(metric => {
      values.push({
        description: metric.description,
        value: metric.value,
        colorType: getValueColorType(metric.value),
      });
    });
  } else {
    values.push({
      description: props.description,
      value: props.data,
      colorType: getValueColorType(props.data),
    });
  }

  return values;
});
const thresholdsData = ref([]);
const lineChartOptions = ref({
  scales: {
    x: {
      type: "time",
      time: {
        unit: "minute",
        displayFormats: {
          minute: "HH:mm",
        },
      },
      min: new Date(new Date().getTime() - props.bufferSize * 60 * 1000),
      max: new Date(),
      ticks: {
        display: user.settings.showXLabel,
      },
      grid: {
        drawOnChartArea: false,
        drawTicks: true,
      },
    },
    y: {
      type: "linear",
      min: props.min,
      max: props.max,
      ticks: {
        stepSize: getBinaryStepSize(props.unit, props.max),
        // Même multiple pour toutes les graduations, celui de la plus haute : 500 MHz s'écrit
        // « 0.5 » sous 1 GHz, et non « 500 »
        callback(value, index, ticks) {
          const { divisor } = getCommonScale(ticks.at(-1).value, props.unit);

          return parseFloat((value / divisor).toFixed(labelPrecision.value));
        },
      },
      grid: {
        drawOnChartArea: true,
        drawTicks: true,
      },
    },
  },
  interaction: {
    intersect: false,
    mode: "index",
  },
  responsive: true,
  maintainAspectRatio: false,
  animations: {
    x: {
      duration: computed(() => (user.settings.chartAnimation ? user.chartInterval : 0)),
    },
    y: {
      duration: 0,
    },
  },
  onHover: context => {
    // Watchdog to avoid tooltip staying on the chart when mouse is not over it
    if (context.type === "mouseout") {
      setTimeout(() => {
        context.chart?.tooltip?.setActiveElements([], { x: 0, y: 0 });
        context.chart?.tooltip?.update();
      }, 1000);
    }
  },
  plugins: {
    tooltip: {
      enabled: true,
      position: "bottom",
      callbacks: {
        title(context) {
          if (context[0].label) {
            return new Date(context[0].parsed.x).toLocaleTimeString(locale.value);
          } else {
            return "";
          }
        },
        label(context) {
          const label = context.dataset.label || "";
          const value = formatValue({
            unit: props.unit,
            value: context.parsed.y,
            precision: labelPrecision.value,
            showUnit: true,
          });
          return label + " " + value;
        },
      },
    },
    annotation: {
      annotations: computed(() => {
        const annotations = {};
        const lineWidth = 1;
        const borderDash = [5, 5];

        if (thresholdsData.value) {
          const { warning, danger } = thresholdsData.value;

          if (warning) {
            annotations.warningLine = {
              type: "line",
              yMin: warning,
              yMax: warning,
              borderColor: chartTheme.themeComputed.value.warningColor + "80",
              borderWidth: lineWidth,
              borderDash: borderDash,
            };
          }

          if (danger) {
            annotations.dangerLine = {
              type: "line",
              yMin: danger,
              yMax: danger,
              borderColor: chartTheme.themeComputed.value.errorColor + "80",
              borderWidth: lineWidth,
              borderDash: borderDash,
            };
          }
        }

        return annotations;
      }),
    },
    filler: {
      propagate: true,
    },
    crosshair: {
      line: {
        width: 1,
        dashPattern: [2, 2],
        color: chartTheme.themeComputed.value?.primaryColor,
      },
      sync: {
        enabled: computed(() => user.settings.chartCursorSync),
        group: "chartLine",
        suppressTooltips: false,
      },
      snap: {
        enabled: true,
      },
    },
  },
});

function createDataset(description, index = 0) {
  const color = user.settings.chartsColors[description] || chartTheme.getDatasetColor(index);
  return {
    label: description,
    data: rawChartData[description],
    borderColor: color,
    backgroundColor: withOpacity(color, 0.25),
    tension: 0.5,
    borderWidth: 2,
    pointRadius: 0,
    pointHoverRadius: 0,
    fill: "origin",
  };
}

function initializeDatasets() {
  const datasets = [];

  datasets.push(createDataset(props.description));

  if (props.mergedGraphs) {
    props.mergedGraphs.forEach((metric, index) => {
      datasets.push(createDataset(metric.description, index + 1));
    });
  }

  lineChartData.value = { datasets };
}

function updateDatasets(newData) {
  const updateDate = new Date();
  const maxPoints = (props.bufferSize * 60 * 1000) / user.chartInterval;

  function updateDataset(description, value) {
    if (rawChartData[description]) {
      rawChartData[description].unshift({ x: updateDate, y: value });

      if (rawChartData[description].length > maxPoints + 10) {
        rawChartData[description].pop();
      }
    }
  }

  if (Array.isArray(newData)) {
    newData.forEach(dataPoint => {
      updateDataset(dataPoint.description, dataPoint.value);
    });
  } else {
    updateDataset(props.description, newData);
  }

  updateTimeRange(updateDate);
}

function updateTimeRange(now) {
  const chart = chartRef.value?.chart;

  if (chart) {
    chart.options.scales.x.min = new Date(now.getTime() - props.bufferSize * 60 * 1000);
    chart.options.scales.x.max = now;

    chart.update();
  }
}

let updateIntervalId = null;

function initUpdateInterval() {
  if (updateIntervalId) {
    clearInterval(updateIntervalId);
  }

  updateIntervalId = setInterval(() => {
    updateDatasets(props.data);
  }, user.chartInterval);
}

watch(
  () => [props.description, props.mergedGraphs],
  (newValues, oldValues) => {
    let mergedGraphsChanged = !_.isEqual(newValues?.[1], oldValues?.[1]);

    if (mergedGraphsChanged) {
      initChartData();
      initializeDatasets();
    }
  }
);

/**
 * Pas des graduations pour des octets : un multiple de 1024 (1, 2, 4… Go), pour des graduations
 * rondes une fois affichées en base 1024. Chart.js choisit sinon des multiples de 10 (2 000 000 000
 * octets, affichés 1,86 Go). Sans borne haute, pas de pas imposé.
 */
function getBinaryStepSize(unit, max) {
  if (unit !== UNITS.BYTES || !(max > 0)) {
    return undefined;
  }

  const MAX_TICKS = 6;
  let step = Math.pow(BYTES_BASE, Math.floor(Math.log(max) / Math.log(BYTES_BASE)));

  while (max / step > MAX_TICKS) {
    step *= 2;
  }
  while (max / step < MAX_TICKS / 2 && step > 1) {
    step /= 2;
  }
  return step;
}

// Les bornes changent quand on fusionne ou défusionne des graphiques
watch(
  () => [props.min, props.max],
  ([min, max]) => {
    const stepSize = getBinaryStepSize(props.unit, max);

    lineChartOptions.value.scales.y.min = min;
    lineChartOptions.value.scales.y.max = max;
    lineChartOptions.value.scales.y.ticks.stepSize = stepSize;

    if (chartRef.value) {
      chartRef.value.chart.options.scales.y.min = min;
      chartRef.value.chart.options.scales.y.max = max;
      chartRef.value.chart.options.scales.y.ticks.stepSize = stepSize;
      chartRef.value.chart.update("none");
    }
  }
);

watch(
  () => user.chartInterval,
  () => {
    initUpdateInterval();
  }
);

watch(
  () => user.settings.chartsColors,
  () => {
    initializeDatasets();
  },
  {
    deep: true,
  }
);

watch(
  () => user.settings.showXLabel,
  () => {
    if (chartRef.value) {
      chartRef.value.chart.options.scales.x.ticks.display = user.settings.showXLabel;
    }
  }
);

/**
 * Applique les couleurs du thème au graphique déjà affiché. Changer les valeurs par défaut de
 * Chart.js (useChartTheme) ne suffit pas : un graphique créé garde les couleurs lues à sa création.
 */
function applyThemeToOptions(options) {
  const theme = chartTheme.themeComputed.value;

  ["x", "y"].forEach(axis => {
    const scale = options.scales[axis];

    scale.grid.color = theme.gridColor;
    scale.ticks.color = theme.subtextColor;
    scale.border = { ...scale.border, color: theme.borderColor };
  });
  Object.assign(options.plugins.tooltip, {
    backgroundColor: theme.backgroundColor,
    borderColor: theme.borderColor,
    titleColor: theme.textColor,
    bodyColor: theme.textColor,
    footerColor: theme.textColor,
  });
  options.plugins.crosshair.line.color = theme.primaryColor;
}

watch(chartTheme.currentTheme, () => {
  applyThemeToOptions(lineChartOptions.value);
  // Les séries reprennent la palette du thème (sauf couleur choisie par l'utilisateur)
  initializeDatasets();

  if (chartRef.value?.chart) {
    applyThemeToOptions(chartRef.value.chart.options);
    chartRef.value.chart.update("none");
  }
});

function getValueColorType(value) {
  if (value === null || value === undefined) {
    return "default";
  }
  if (chartTools.value) {
    let { warning, danger } = chartTools.value.thresholds;

    if (value >= warning && value < danger) {
      return "warning";
    } else if (value > danger) {
      return "error";
    } else {
      return "primary";
    }
  }
  return "default";
}

const labelPrecision = computed(() => {
  switch (props.unit) {
    case UNITS.CELSIUS:
    case UNITS.PERCENT:
      return 0;
    default:
      return 2;
  }
});

onMounted(() => {
  initChartData();
  initializeDatasets();
  initUpdateInterval();
});

onUnmounted(() => {
  if (updateIntervalId) {
    clearInterval(updateIntervalId);
  }
});
</script>

<template>
  <n-card
    :key="'#' + chartId"
    :class="{
      'edit-mode': editMode,
    }"
    class="chart-card"
    size="small"
    @mouseenter="showTools = true"
    @mouseleave="showTools = false">
    <template v-if="user.settings.showChartTitle" #header>
      <n-space :wrap="false">
        <app-icon :name="props.icon" />
        <n-ellipsis :line-clamp="1">
          <template #default>
            <n-text>{{ props.title }}</n-text>
          </template>
          <template #tooltip>
            {{ props.title }}
          </template>
        </n-ellipsis>
      </n-space>
    </template>
    <template #header-extra>
      <n-tag v-if="!props.available" :bordered="false" round size="small" type="warning">
        {{ t("charts.unavailable.tag") }}
      </n-tag>
      <n-flex v-else :size="5" justify="end">
        <chart-line-stats
          :animation-duration="numberAnimationDuration"
          :chart-id="chartId"
          :edit-mode="editMode"
          :last-value-collection="lastValuesCollection"
          :precision="labelPrecision"
          :unit="props.unit" />
      </n-flex>
    </template>
    <template #default>
      <n-flex
        v-if="!props.available"
        :size="6"
        align="center"
        class="chart-unavailable"
        justify="center"
        vertical>
        <n-text strong>{{ t("charts.unavailable.title") }}</n-text>
        <n-text class="chart-unavailable-text" depth="3">
          {{ t("charts.unavailable.description") }}
        </n-text>
        <n-flex justify="center" size="large">
          <n-button size="small" text @click="emit('hide')">
            <template #icon>
              <app-icon name="eye-off" />
            </template>
            {{ t("charts.unavailable.hide") }}
          </n-button>
        </n-flex>
        <transition name="fade-skeleton">
          <n-skeleton v-if="editMode" :animated="false" :sharp="false" class="chart-skeleton" />
        </transition>
      </n-flex>
      <div v-else v-show="isChartVisible" class="chart-wrapper">
        <Line ref="chartRef" :data="lineChartData" :options="lineChartOptions" />
        <transition name="fade-skeleton">
          <n-skeleton v-if="editMode" :animated="false" :sharp="false" class="chart-skeleton" />
        </transition>
      </div>
    </template>
    <template v-if="props.description" #footer>
      <n-flex align="center" justify="space-between" size="large">
        <n-flex align="center">
          <chart-line-last-value
            :animation-duration="numberAnimationDuration"
            :chart-id="chartId"
            :edit-mode="editMode"
            :icon="props.icon"
            :last-value-collection="lastValuesCollection"
            :precision="labelPrecision"
            :unit="props.unit" />
        </n-flex>
        <template v-if="!user.settings.showChartTitle && props.available">
          <n-flex :size="5" justify="end">
            <chart-line-stats
              :animation-duration="numberAnimationDuration"
              :chart-id="chartId"
              :edit-mode="editMode"
              :last-value-collection="lastValuesCollection"
              :precision="labelPrecision"
              :unit="props.unit" />
          </n-flex>
        </template>
      </n-flex>
      <transition name="scale">
        <n-flex v-show="showTools && !editMode" class="card-tools" justify="flex-end">
          <n-popover :show-arrow="false">
            <template #trigger>
              <n-button size="small" text @click="emit('editOrders')">
                <template #icon>
                  <app-icon name="edit" />
                </template>
              </n-button>
            </template>
            <template #default>{{ t("charts.organize") }}</template>
          </n-popover>
          <chart-line-tools
            ref="chartTools"
            v-model:thresholds-data="thresholdsData"
            :chart-id="chartId"
            :max="props.max" />
        </n-flex>
      </transition>
    </template>
  </n-card>
</template>

<style lang="sass" scoped>
.chart-wrapper
  position: relative

  canvas
    height: v-bind('user.settings.chartHeight + "em"') !important

  .chart-skeleton
    position: absolute
    top: 0
    left: 0
    right: 0
    bottom: 0
    height: 100%
    background-color: var(--n-color-embedded-modal)

.chart-unavailable
  position: relative
  min-height: v-bind('user.settings.chartHeight + "em"')
  padding: 1em
  text-align: center
  border: 1px dashed var(--n-border-color)
  border-radius: var(--n-border-radius)

  .chart-unavailable-text
    max-width: 30em
    font-size: .9em

  .chart-skeleton
    position: absolute
    inset: 0
    height: 100%
    background-color: var(--n-color-embedded-modal)

.chart-card
  &.edit-mode
    cursor: grab

  .chart-title-extra
    white-space: nowrap

  ::v-deep()
    .n-card-header
      column-gap: 1em

      .n-card-header__main
        display: flex
        flex-flow: column

        > *
          line-height: 1.2em

    h1, h2, h3, h4, h5, h6
      margin: unset

.card-tools
  position: absolute
  right: 0
  bottom: 0
  padding: .5em
</style>
