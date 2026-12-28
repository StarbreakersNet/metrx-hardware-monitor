<script setup>
import AppSpin from "@/components/AppSpin.vue";
import SButton from "@/components/c/sButton.vue";
import SCard from "@/components/c/sCard.vue";
import SEmpty from "@/components/c/sEmpty.vue";
import SText from "@/components/c/sText.vue";
import STooltip from "@/components/c/sTooltip.vue";
import ChartLine from "@/components/Charts/ChartLine.vue";
import GraphSummaryMergeModal from "@/components/GraphSummaryMergeModal.vue";
import AppPage from "@/components/Layouts/AppPage.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useMinWidth } from "@/composables/useMinWidth";
import { useRemoteStore } from "@/stores/remote";
import { useSystemStore } from "@/stores/system";
import {
  getActiveMerges,
  getChartEntries,
  getMergeableEntries,
  getVisibleEntries,
} from "@/models/chartEntries";
import { REMOTE_ORDER } from "@/models/remoteEntries";
import { UNITS } from "@/models/units";
import { useUserStore } from "@/stores/user";
import _ from "lodash";
import { useLoadingBar } from "naive-ui";
import { computed, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { VueDraggable } from "vue-draggable-plus";

const system = useSystemStore();
const remote = useRemoteStore();
const user = useUserStore();
const loadingBar = useLoadingBar();
const { t, locale } = useI18n();

const TILE_GAP = 12;
const TILE_MIN_WIDTH = 250;

// En dessous, la barre du mode édition n'a pas la place d'écrire ses actions
const LABELS_MIN_WIDTH = 790;
const page = ref(null);
const isWide = useMinWidth(page, LABELS_MIN_WIDTH);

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

function setSummary() {
  // Tuiles masquées depuis la page Sondes exclues ; les non disponibles restent affichées
  let list = getVisibleEntries(
    [
      ...getChartEntries(system.metrics, {
        cpuInfo: system.info.cpu,
        cpuPeakClock: system.cpuPeakClock,
      }),
      ...remote.entries,
    ],
    user.settings.chartsHidden
  ).map(entry => ({
    ...entry,
    title: t(`charts.titles.${entry.titleKey}`),
    order: user.settings.chartsOrder[entry.id] ?? (entry.machine ? REMOTE_ORDER : 0),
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
      mergedGraphs: linkedGraphs.map(({ id, title, description, icon, min, max, machine }) => ({
        id,
        title,
        description,
        icon,
        min,
        max,
        machine,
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
  { icon: "layers-linked", label: t("charts.merge"), run: () => (showMergeModal.value = true) },
  { icon: "rotate-2", label: t("charts.resetOrder"), run: resetChartsOrder },
  { icon: "check", label: t("charts.done"), type: "primary", run: toggleEditMode },
]);

onMounted(() => {
  loadingBar.start();
  watch(
    [
      () => system.metrics,
      () => remote.entries,
      locale,
      () => JSON.stringify(user.settings.chartsHidden),
    ],
    () => {
      setSummary();
    },
    {
      immediate: true,
    }
  );
});

function hideChart({ id, mergedGraphs = [] }) {
  [id, ...mergedGraphs.map(graph => graph.id)].forEach(tileId => {
    user.settings.chartsHidden[tileId] = true;
  });
}
</script>

<template>
  <app-page ref="page" :class="{ 'is-editing': editMode }">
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
            :machine="item.machine"
            :max="item.max"
            :merged-graphs="item.mergedGraphs"
            :min="item.min"
            :style="getFormatedStyle(index)"
            :title="item.title"
            :unit="item.unit"
            class="graph-item"
            @edit-orders="toggleEditMode()"
            @hide="hideChart(item)" />
        </transition-group>
      </vue-draggable>
      <s-empty
        v-if="hasMetrics && !listSummary.length"
        :description="t('charts.empty')"
        class="tw:py-12" />
    </app-spin>
    <transition name="insert">
      <s-card v-if="editMode" class="edit-bar" size="small">
        <div class="edit-content">
          <s-text class="edit-hint" depth="3">{{ t("charts.organizeHint") }}</s-text>
          <s-tooltip v-for="action in editActions" :key="action.icon" :disabled="isWide">
            <template #trigger>
              <s-button :aria-label="action.label" :type="action.type" @click="action.run()">
                <template #icon>
                  <app-icon :name="action.icon" />
                </template>
                <template v-if="isWide" #default>{{ action.label }}</template>
              </s-button>
            </template>
            {{ action.label }}
          </s-tooltip>
        </div>
      </s-card>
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

// La dernière rangée peut remonter au-dessus de la barre
.is-editing
  padding-bottom: 80px

.edit-bar
  position: fixed
  z-index: 20
  bottom: 16px
  left: 0
  right: 0
  width: fit-content
  max-width: calc(100% - 32px)
  margin: auto
  box-shadow: 0 6px 24px rgba(0, 0, 0, .35)

.edit-content
  display: flex
  align-items: center
  gap: 8px

.edit-hint
  margin-right: 8px
</style>
