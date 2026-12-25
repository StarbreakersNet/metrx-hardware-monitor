<script setup>
import AppSpin from "@/components/AppSpin.vue";
import SButton from "@/components/c/sButton.vue";
import SEmpty from "@/components/c/sEmpty.vue";
import SFloatButton from "@/components/c/sFloatButton.vue";
import STooltip from "@/components/c/sTooltip.vue";
import ChartLine from "@/components/Charts/ChartLine.vue";
import GraphSummaryMergeModal from "@/components/GraphSummaryMergeModal.vue";
import AppPage from "@/components/Layouts/AppPage.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useMachineState } from "@/composables/useMachineState";
import { useSystemStore } from "@/stores/system";
import {
  getActiveMerges,
  getChartEntries,
  getMergeableEntries,
  getVisibleEntries,
} from "@/models/chartEntries";
import { UNITS } from "@/models/units";
import { useUserStore } from "@/stores/user";
import _ from "lodash";
import { useLoadingBar } from "naive-ui";
import { computed, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { VueDraggable } from "vue-draggable-plus";

const system = useSystemStore();
const user = useUserStore();
const loadingBar = useLoadingBar();
const { t, locale } = useI18n();
const { sentence, level, alerts, machine, describe } = useMachineState();

const TILE_GAP = 12;
const TILE_MIN_WIDTH = 250;

const listSummary = ref([]);
const editMode = ref(false);
const showMergeModal = ref(false);

const hasMetrics = computed(() => Object.keys(system.metrics).length > 0);

const colNumber = computed(() => {
  return user.settings.chartColumns ?? 2;
});

/** Largeur d'une tuile : le nombre de colonnes choisi, moins quand la fenêtre est trop étroite */
const tileBasis = computed(() => {
  const gaps = (colNumber.value - 1) * TILE_GAP;

  return `max(${TILE_MIN_WIDTH}px, calc((100% - ${gaps}px) / ${colNumber.value} - 1px))`;
});

const description = computed(() => {
  if (editMode.value) {
    return t("charts.organizeHint");
  }

  // La phrase attend qu'un seuil reste dépassé (useMachineState) : la liste suit
  const others = level.value === "normal" ? "" : alerts.value.slice(1).map(describe).join(", ");

  return others ? t("state.also", { list: others }) : machine.value.join(" · ");
});

function setSummary() {
  // Tuiles masquées depuis la page Sondes exclues ; les non disponibles restent affichées
  let list = getVisibleEntries(
    getChartEntries(system.metrics, {
      cpuInfo: system.info.cpu,
      cpuPeakClock: system.cpuPeakClock,
    }),
    user.settings.chartsHidden
  ).map(entry => ({
    ...entry,
    title: t(`charts.titles.${entry.titleKey}`),
    order: user.settings.chartsOrder[entry.id] ?? 0,
  }));

  list = _.sortBy(list, "order");
  list = processMergedCharts(list);

  listSummary.value = list;
  loadingBar.finish();
}

function processMergedCharts(list) {
  // Seules les tuiles dont la valeur est remontée se fusionnent
  const merges = getActiveMerges(
    user.settings.chartsMerged,
    getMergeableEntries(list, user.settings.chartsHidden)
  );
  const mergedIds = Object.values(merges).flat();
  const filteredList = list.filter(item => !mergedIds.includes(item.id));

  return filteredList.map(graph => {
    const linkedGraphIds = merges[graph.id] ?? [];

    if (!linkedGraphIds.length) {
      return graph;
    }

    const linkedGraphs = linkedGraphIds.map(id => list.find(item => item.id === id));
    const allLinked = [graph, ...linkedGraphs];

    return {
      ...graph,
      // RAM et VRAM ensemble : « Mémoire » plutôt que le titre de la première tuile
      title: graph.unit === UNITS.BYTES ? t("charts.titles.memory") : graph.title,
      // L'échelle couvre toutes les séries fusionnées (ex. VRAM 8 Go + RAM 32 Go)
      min: getMergedBound(
        allLinked.map(item => item.min),
        Math.min
      ),
      max: getMergedBound(
        allLinked.map(item => item.max),
        Math.max
      ),
      value: [
        { description: graph.description, value: graph.value },
        ...linkedGraphs.map(({ description, value }) => ({ description, value })),
      ],
      mergedGraphs: linkedGraphs.map(({ id, title, description, icon, min, max }) => ({
        id,
        title,
        description,
        icon,
        min,
        max,
      })),
    };
  });
}

// Sans borne sur l'une des séries, l'échelle reste automatique
function getMergedBound(bounds, pick) {
  return bounds.every(Number.isFinite) ? pick(...bounds) : undefined;
}

function getFormatedStyle(index) {
  return {
    "transition-delay": index * 0.05 + "s",
    "flex-basis": tileBasis.value,
  };
}

function toggleEditMode() {
  editMode.value = !editMode.value;
}

async function updateChartsOrder() {
  user.settings.chartsOrder = {};

  listSummary.value.forEach((item, index) => {
    user.settings.chartsOrder[item.id] = index;
  });
}

function resetChartsOrder() {
  user.settings.chartsOrder = {};
  setSummary();
  editMode.value = false;
}

const editActions = computed(() => [
  { icon: "rotate-2", label: t("charts.resetOrder"), run: resetChartsOrder },
  { icon: "layers-linked", label: t("charts.merge"), run: () => (showMergeModal.value = true) },
  { icon: "check", label: t("charts.done"), run: () => (editMode.value = false) },
]);

onMounted(() => {
  loadingBar.start();
  watch(
    [() => system.metrics, locale, () => JSON.stringify(user.settings.chartsHidden)],
    () => {
      setSummary();
    },
    {
      immediate: true,
    }
  );
});

function hideChart(id) {
  user.settings.chartsHidden[id] = true;
}
</script>

<template>
  <app-page :description="description" :title="editMode ? t('charts.organize') : sentence">
    <template #actions>
      <s-button v-if="listSummary.length" quaternary @click="toggleEditMode()">
        <template #icon>
          <app-icon :name="editMode ? 'check' : 'edit'" />
        </template>
        {{ t(editMode ? "charts.done" : "charts.arrange") }}
      </s-button>
    </template>
    <app-spin :show="!hasMetrics">
      <vue-draggable
        ref="draggableListRef"
        v-model="listSummary"
        :animation="300"
        :disabled="!editMode"
        target=".sort-target"
        @update="updateChartsOrder()">
        <transition-group
          class="graph-grid sort-target tw:gap-3"
          name="fade-y"
          tag="div"
          type="transition">
          <chart-line
            v-for="(item, index) in listSummary"
            :key="item.id"
            :buffer-size="user.settings.chartBufferSize"
            :chart-key="item.id"
            :data="item.value"
            :available="item.available"
            :description="item.description"
            :edit-mode="editMode"
            :icon="item.icon"
            :max="item.max"
            :merged-graphs="item.mergedGraphs"
            :min="item.min"
            :style="getFormatedStyle(index)"
            :title="item.title"
            :unit="item.unit"
            class="graph-item"
            @edit-orders="toggleEditMode()"
            @hide="hideChart(item.id)" />
        </transition-group>
      </vue-draggable>
      <s-empty
        v-if="hasMetrics && !listSummary.length"
        :description="t('charts.empty')"
        class="tw:py-12" />
    </app-spin>
    <transition name="insert">
      <s-float-button
        v-if="editMode"
        :aria-label="t('charts.organize')"
        bottom="2em"
        left="0"
        menu-trigger="hover"
        position="fixed"
        right="0"
        style="margin: auto"
        type="primary">
        <app-icon name="dots-vertical" />
        <template #menu>
          <s-tooltip v-for="action in editActions" :key="action.icon" placement="right">
            <template #trigger>
              <s-float-button :aria-label="action.label" @click="action.run()">
                <app-icon :name="action.icon" />
              </s-float-button>
            </template>
            {{ action.label }}
          </s-tooltip>
        </template>
      </s-float-button>
    </transition>
    <graph-summary-merge-modal v-model:show="showMergeModal" />
  </app-page>
</template>

<style lang="sass" scoped>
.graph-grid
  display: flex
  flex-flow: row wrap
  min-height: 5em

.graph-item
  flex-grow: 1
  flex-shrink: 1
  width: auto
  min-width: 0
</style>
