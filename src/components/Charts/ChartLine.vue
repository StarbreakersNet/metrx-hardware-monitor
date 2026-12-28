<script setup>
import { BYTES_BASE, formatValue, getCommonScale, withOpacity } from "@/appUtils";
import SButton from "@/components/c/sButton.vue";
import SCard from "@/components/c/sCard.vue";
import SEllipsis from "@/components/c/sEllipsis.vue";
import SEmpty from "@/components/c/sEmpty.vue";
import SFlex from "@/components/c/sFlex.vue";
import SPopover from "@/components/c/sPopover.vue";
import SSkeleton from "@/components/c/sSkeleton.vue";
import STag from "@/components/c/sTag.vue";
import SText from "@/components/c/sText.vue";
import STooltip from "@/components/c/sTooltip.vue";
import { UNITS } from "@/models/units";
import { continuousRefresh, registerTooltipCustoms } from "@/components/Charts/ChartJsCustoms";
import { PIN_COLUMN_GAP, PIN_GAP, PIN_WIDTH, pinsPlugin } from "@/components/Charts/ChartJsPins";
import ChartLineLastValue from "@/components/Charts/ChartLineLastValue.vue";
import ChartLineSize from "@/components/Charts/ChartLineSize.vue";
import ChartLineStats from "@/components/Charts/ChartLineStats.vue";
import ChartLineTools from "@/components/Charts/ChartLineTools.vue";
import MachineTag from "@/components/Remote/MachineTag.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { getChartHistory, setChartHistory } from "@/composables/chartHistory";
import { useChartTheme } from "@/composables/chartJsThemeBuilder";
import { isWindowVisible } from "@/composables/windowVisibility";
import { getSerieIcon } from "@/models/chartEntries";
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
  continuousRefresh,
  pinsPlugin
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
  // Machine d'où vient la mesure, si ce n'est pas celle-ci : { id, name, online }
  machine: {
    type: Object,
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
  // Tuile d'exemple (page Paramètres) : elle reprend la courbe de l'accueil, sans l'organiser
  preview: {
    type: Boolean,
    default: false,
  },
  // La machine ne remonte pas la valeur : tuile « Non disponible », sans courbe ni faux zéro
  available: {
    type: Boolean,
    default: true,
  },
  // Place choisie dans la grille de l'accueil : { columns, rows }
  size: {
    type: Object,
    default: () => ({ columns: 1, rows: 1 }),
  },
  maxColumns: {
    type: Number,
    default: 1,
  },
  // Mode dashboard : la courbe prend la hauteur laissée par la grille, au lieu de celle des réglages
  fill: {
    type: Boolean,
    default: false,
  },
});

const emit = defineEmits(["editOrders", "hide", "update:size"]);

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

const isValueVisible = computed(() => {
  return chartConfig.value?.showValue ?? user.settings.chartsDefault.showValue;
});

const showMachineTag = computed(() => Boolean(props.machine) && series.value.length === 1);

/** Sans titre ni valeur, pas d'en-tête : son espace resterait vide au-dessus de la courbe */
const hasHeader = computed(
  () =>
    user.settings.showChartTitle ||
    showMachineTag.value ||
    isValueVisible.value ||
    series.value.length > 1 ||
    !props.available
);

/** Ce qui reste d'une tuile trop basse pour tout montrer : sa valeur, sauf si elle est masquée */
const compactClass = computed(() => {
  if (props.editMode || !props.available || isValueVisible.value) {
    return null;
  }
  return isChartVisible.value ? "is-curve-only" : "is-stats-only";
});

const chartHeight = computed(() => `${user.settings.chartHeight * props.size.rows}em`);

/** Tuiles réunies dans celle-ci : la sienne, puis celles fusionnées avec elle */
const series = computed(() => {
  const list = [
    {
      id: chartId.value,
      title: props.title,
      description: props.description,
      machine: props.machine,
    },
    ...(props.mergedGraphs ?? []),
  ];
  const names = list.map(getSerieName);

  return list.map(({ id, title, description, machine }, index) => {
    const isAmbiguous = names.indexOf(names[index]) !== names.lastIndexOf(names[index]);

    return {
      id,
      // Utilisation et ventilateur du même GPU : le nom du GPU ne suffit pas
      name: isAmbiguous ? `${names[index]} · ${title}` : names[index],
      icon: getSerieIcon(id),
      machine,
      colorKey: getColorKey({ id, description, machine }, isAmbiguous && index > 0),
    };
  });
});
const rawChartData = {};

function initChartData() {
  Object.keys(rawChartData).forEach(key => {
    delete rawChartData[key];
  });

  series.value.forEach(({ id }) => {
    rawChartData[id] = getChartHistory(id);

    if (!props.preview) {
      setChartHistory(id, rawChartData[id]);
    }
  });
}

const showTools = ref(false);
// Plus court que l'intervalle entre deux mesures : une animation qui dure tout l'intervalle fait
// redessiner la fenêtre en continu
const numberAnimationDuration = 400;
const lineChartData = ref({
  datasets: [],
});
const lastValuesCollection = computed(() => {
  const values = getValues(props.data);

  return series.value.map((serie, index) => ({
    ...serie,
    value: values[index],
    color: getSerieColor(serie, index),
    colorType: getValueColorType(values[index]),
  }));
});

/** À côté de la RAM, « GPU » ne dit pas que c'est sa mémoire */
function getSerieName({ id, description, machine }) {
  const name = id.startsWith("vramusage#") ? description.replace("GPU", "VRAM") : description;

  return machine ? `${name} · ${machine.name}` : name;
}

function getColorKey({ id, description, machine }, isAmbiguous) {
  if (isAmbiguous) {
    return id;
  }
  return machine ? `${description}@${machine.id}` : description;
}

function getSerieColor({ colorKey }, index) {
  return user.settings.chartsColors[colorKey] || chartTheme.getDatasetColor(index);
}

/** Une valeur par série, dans le même ordre */
function getValues(data) {
  return Array.isArray(data) ? data.map(({ value }) => value) : [data];
}

const thresholdsData = ref([]);
const pinColors = computed(() => ({
  off: chartTheme.themeComputed.value.borderColor,
  warning: chartTheme.themeComputed.value.warningColor,
  danger: chartTheme.themeComputed.value.errorColor,
}));
const pinThresholds = computed(() => chartTools.value?.thresholds ?? {});
const lineChartOptions = ref({
  layout: {
    padding: {
      top: 4,
      right: computed(() => PIN_GAP + series.value.length * (PIN_WIDTH + PIN_COLUMN_GAP)),
    },
  },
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
        tickLength: 5,
      },
      border: { display: false },
    },
    y: {
      type: "linear",
      min: props.min,
      max: props.max,
      ticks: {
        padding: 8,
        font: { size: 11 },
        stepSize: getBinaryStepSize(props.unit, props.max),
        // Même multiple pour toutes les graduations, celui de la plus haute : 500 MHz s'écrit
        // « 0.5 » sous 1 GHz, et non « 500 »
        callback(value, index, ticks) {
          const { divisor } = getCommonScale(ticks.at(-1).value, props.unit);

          return parseFloat((value / divisor).toFixed(2)).toLocaleString(locale.value);
        },
      },
      grid: {
        drawOnChartArea: true,
        drawTicks: false,
      },
      border: { display: false },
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
    pins: {
      colors: pinColors,
      thresholds: pinThresholds,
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

function createDataset(serie, index) {
  const color = getSerieColor(serie, index);
  return {
    label: serie.name,
    data: rawChartData[serie.id],
    borderColor: color,
    backgroundColor: withOpacity(color, series.value.length > 1 ? 0.08 : 0.16),
    tension: 0.5,
    borderWidth: 2,
    pointRadius: 0,
    pointHoverRadius: 0,
    fill: "origin",
  };
}

function initializeDatasets() {
  lineChartData.value = { datasets: series.value.map(createDataset) };
}

function updateDatasets(newData) {
  const updateDate = new Date();
  const maxPoints = (props.bufferSize * 60 * 1000) / user.chartInterval;

  getValues(newData).forEach((value, index) => {
    const points = rawChartData[series.value[index]?.id];

    if (points) {
      points.unshift({ x: updateDate, y: value });

      if (points.length > maxPoints + 10) {
        points.pop();
      }
    }
  });

  updateTimeRange(updateDate);
}

function updateTimeRange(now) {
  const chart = chartRef.value?.chart;

  if (chart && isWindowVisible.value) {
    chart.options.scales.x.min = new Date(now.getTime() - props.bufferSize * 60 * 1000);
    chart.options.scales.x.max = now;

    chart.update();
  }
}

// Les points reçus fenêtre cachée sont gardés sans être dessinés : la courbe les reprend à l'ouverture
watch(isWindowVisible, visible => {
  if (visible) {
    updateTimeRange(new Date());
  }
});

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
    case UNITS.WATT:
      return 0;
    case UNITS.BYTES:
      return 1;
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
  <s-card
    :key="'#' + chartId"
    :class="[
      compactClass,
      {
        'edit-mode': editMode,
        'is-fill': props.fill,
        'is-headless': !hasHeader,
        'is-merged': series.length > 1,
        'is-unavailable': !props.available,
      },
    ]"
    :data-tiles="series.map(serie => serie.id).join(' ')"
    class="chart-card"
    size="small"
    @mouseenter="showTools = true"
    @mouseleave="showTools = false">
    <template v-if="hasHeader" #header>
      <div class="chart-title">
        <app-icon v-if="user.settings.showChartTitle" :name="props.icon" class="chart-icon" />
        <s-ellipsis v-if="user.settings.showChartTitle" :line-clamp="1">
          <template #default>
            <strong v-if="series.length === 1" class="chart-component">
              {{ props.description }}
            </strong>
            {{ props.title }}
          </template>
          <template #tooltip>{{ props.title }} {{ props.description }}</template>
        </s-ellipsis>
        <machine-tag v-if="showMachineTag" :machine="props.machine" />
      </div>
    </template>
    <template #header-extra>
      <s-tag v-if="!props.available" size="small" type="warning">
        {{ t("charts.unavailable.tag") }}
      </s-tag>
      <chart-line-last-value
        v-else
        :animation-duration="numberAnimationDuration"
        :edit-mode="editMode"
        :last-value-collection="lastValuesCollection"
        :precision="labelPrecision"
        :show-value="isValueVisible"
        :unit="props.unit" />
    </template>
    <template #default>
      <s-empty v-if="!props.available" :show-icon="false" class="chart-unavailable">
        <s-text strong>
          {{
            props.machine
              ? t("charts.unavailable.remoteTitle", { name: props.machine.name })
              : t("charts.unavailable.title")
          }}
        </s-text>
        <br />
        {{ t("charts.unavailable.description") }}
        <template #extra>
          <s-button secondary size="small" @click="emit('hide')">
            <template #icon>
              <app-icon name="eye-off" />
            </template>
            {{ t("charts.unavailable.hide") }}
          </s-button>
        </template>
      </s-empty>
      <div v-else v-show="isChartVisible" class="chart-wrapper">
        <Line ref="chartRef" :data="lineChartData" :options="lineChartOptions" />
      </div>
      <transition name="fade-skeleton">
        <div v-if="editMode" class="chart-edit">
          <s-skeleton :animated="false" :sharp="false" class="chart-skeleton" />
          <chart-line-size
            :max-columns="props.maxColumns"
            :size="props.size"
            @update:size="emit('update:size', $event)" />
          <s-tooltip>
            <template #trigger>
              <s-button
                :aria-label="t('charts.hideTile')"
                class="chart-hide"
                size="small"
                @click="emit('hide')">
                <template #icon>
                  <app-icon name="eye-off" />
                </template>
                {{ t("charts.hideTile") }}
              </s-button>
            </template>
            {{ t("charts.hideTileHint") }}
          </s-tooltip>
          <app-icon class="chart-grip" name="grip-vertical" size="22" />
        </div>
      </transition>
    </template>
    <template #footer>
      <chart-line-stats
        v-if="props.available"
        :animation-duration="numberAnimationDuration"
        :chart-id="chartId"
        :edit-mode="editMode"
        :last-value-collection="lastValuesCollection"
        :precision="labelPrecision"
        :unit="props.unit" />
      <transition name="scale">
        <s-flex v-show="showTools && !editMode" class="card-tools" justify="flex-end">
          <s-popover v-if="!props.preview">
            <template #trigger>
              <s-button
                :aria-label="t('charts.organize')"
                size="small"
                text
                @click="emit('editOrders')">
                <template #icon>
                  <app-icon name="edit" />
                </template>
              </s-button>
            </template>
            <template #default>{{ t("charts.organize") }}</template>
          </s-popover>
          <chart-line-tools
            ref="chartTools"
            v-model:thresholds-data="thresholdsData"
            :chart-id="chartId"
            :max="props.max" />
        </s-flex>
      </transition>
    </template>
  </s-card>
</template>

<style lang="sass" scoped>
.chart-card
  container: tile / inline-size

  &.is-unavailable
    border-style: dashed
    background: transparent

  &.edit-mode
    cursor: grab
    border-style: dashed
    border-color: var(--mx-brand)

  :deep(> .n-card-header)
    column-gap: 10px
    min-height: 34px
    padding: 12px 14px 8px 16px

  :deep(> .n-card-header .n-card-header__main)
    min-width: 0
    font-size: 14px
    font-weight: 400

  :deep(> .n-card-content)
    position: relative
    display: flex
    flex-direction: column
    padding: 0 14px 0 16px

  :deep(> .n-card__footer)
    min-height: 26px
    padding: 6px 14px 10px 16px

.chart-title
  display: flex
  align-items: center
  gap: 8px
  min-width: 0
  color: var(--mx-muted)

.chart-icon
  flex-shrink: 0

.chart-component
  margin-right: 3px
  font-weight: 600
  color: var(--mx-text)

// Les valeurs d'un graphique fusionné passent sous son titre quand la place manque
.is-merged
  :deep(> .n-card-header)
    flex-wrap: wrap
    row-gap: 4px

  :deep(> .n-card-header .n-card-header__main)
    flex: 1 0 auto

.chart-wrapper
  position: relative
  flex: 1 0 auto
  height: v-bind(chartHeight)

  :deep(canvas)
    position: absolute
    inset: 0
    // Chart.js ne suit une nouvelle taille qu'au dessin suivant : la courbe ne déborde pas d'ici là
    width: 100% !important
    height: 100% !important

.chart-unavailable
  justify-content: center
  flex: 1
  min-height: v-bind(chartHeight)

  :deep(.n-empty__description)
    max-width: 34em
    text-align: center
    text-wrap: balance

.chart-edit
  position: absolute
  inset: 0 14px 0 16px
  display: flex
  align-items: center
  justify-content: center
  gap: 14px

  .chart-skeleton
    position: absolute
    inset: 0
    height: 100%
    background-color: var(--mx-raised)

  .n-button
    background: var(--mx-card)

  .chart-grip
    position: relative
    color: var(--mx-muted)

.is-headless
  :deep(> .n-card-content)
    padding-top: 12px

  .chart-edit
    top: 12px

.card-tools
  position: absolute
  right: 0
  bottom: 0
  padding: .5em
  background: var(--mx-card)
  border-radius: 10px

.is-fill
  container-type: size

  :deep(> .n-card-content)
    min-height: 0

  .chart-wrapper,
  .chart-unavailable
    flex: 1 1 0
    height: 0
    min-height: 0
    overflow: hidden

// Une tuile basse du mode dashboard perd d'abord ses statistiques, puis sa courbe, puis les noms.
// Quand la valeur est masquée, la courbe reste à sa place, ou les statistiques sans courbe. Les
// tuiles les plus basses n'ont la place de rien d'autre : la valeur y revient.
// Mêmes hauteurs dans ChartLineLastValue.vue et models/chartLayout.js
@container tile (max-height: 160px)
  .chart-card:not(.is-stats-only) .stats,
  .chart-unavailable :deep(.n-empty__description)
    display: none

  .chart-card :deep(> .n-card__footer)
    min-height: 0
    padding-block: 0 10px

@container tile (max-height: 120px)
  .chart-card :deep(> .n-card-header)
    padding-block: 7px 3px

  .chart-card :deep(> .n-card__footer)
    padding-bottom: 6px

@container tile (max-height: 91px)
  .chart-card:not(.is-curve-only) .chart-wrapper,
  .chart-unavailable
    display: none

  .chart-card :deep(> .n-card-header)
    flex: 1
    flex-flow: column
    align-items: flex-start
    justify-content: center
    gap: 2px
    padding-block: 0

  .chart-card :deep(> .n-card-header .n-card-header__main)
    flex: none
    max-width: 100%
    font-size: 13px

  // Les actions du mode édition remplacent la valeur, à droite du titre
  .chart-card :deep(> .n-card-content)
    position: static
    flex: none

  .edit-mode :deep(> .n-card-header)
    padding-right: 136px

  .edit-mode :deep(:is(.last-values, .machine-tag)),
  .chart-edit .chart-skeleton,
  .chart-edit .chart-grip,
  .chart-hide :deep(.n-button__content)
    display: none

  .chart-hide :deep(.n-button__icon)
    margin: 0

  .chart-edit
    inset: 0 10px 0 auto
    gap: 6px

  .chart-card :deep(> .n-card__footer)
    padding: 0

  .is-stats-only .stats
    flex-wrap: nowrap
    gap: 3px
    overflow: hidden

    :deep(.n-tag)
      padding: 0 5px

  .is-headless.is-stats-only :deep(> .n-card__footer)
    margin-block: auto
    padding: 0 10px

@container tile (min-height: 63.01px) and (max-height: 91px)
  .is-curve-only :deep(> .n-card-header)
    flex: none
    flex-flow: row
    align-items: center
    justify-content: space-between
    min-height: 0
    padding-top: 6px

  .is-curve-only :deep(> .n-card-header .n-card-header__main)
    flex: 1 1 0

  .is-curve-only :deep(.last-values)
    flex-wrap: nowrap

  .is-curve-only :deep(.last-value)
    height: 22px

  .is-curve-only :deep(> .n-card-content)
    position: relative
    flex: 1

  .is-stats-only:not(.is-headless) :deep(> .n-card__footer)
    padding: 0 10px 8px


@container tile (max-height: 63px)
  .is-fill:not(.is-headless) .chart-wrapper,
  .is-fill:not(.is-headless) .stats
    display: none

  .is-headless.is-curve-only :deep(> .n-card-content)
    position: relative
    flex: 1
    padding-block: 6px


  .chart-card :deep(> .n-card-header)
    flex-flow: row
    align-items: center
    gap: 10px

  .chart-card :deep(> .n-card-header .n-card-header__main)
    flex: 1 1 0

// La machine reste dans la bulle de l'étiquette
@container tile (max-height: 160px) and (max-width: 240px)
  .chart-title :deep(.machine-tag)
    flex: none
    min-width: 0

    .n-tag__content
      display: none

@container tile (max-height: 63px) and (max-width: 240px)
  .chart-card:not(.edit-mode) .chart-title :deep(.n-ellipsis),
  .is-merged:not(.edit-mode) .chart-title
    display: none

  .chart-card:not(.edit-mode) :deep(> .n-card-header)
    justify-content: flex-start
    gap: 4px
    padding-inline: 10px

  .chart-card:not(.edit-mode) :deep(> .n-card-header .n-card-header__main)
    flex: none

  .chart-title
    gap: 4px

  .chart-title :deep(.machine-tag)
    padding: 0
    background: none

@container tile (max-height: 91px) and (max-width: 170px)
  .edit-mode :deep(> .n-card-header)
    padding-right: 90px

  .chart-edit :deep(.n-button__content)
    display: none

  .chart-edit :deep(.n-button__icon)
    margin: 0
</style>
