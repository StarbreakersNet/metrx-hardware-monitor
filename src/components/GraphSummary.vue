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
import { useElementSize } from "@/composables/useElementSize";
import { useMinWidth } from "@/composables/useMinWidth";
import { useRemoteStore } from "@/stores/remote";
import { useSystemStore } from "@/stores/system";
import {
  getActiveMerges,
  getChartEntries,
  getMergeableEntries,
  getVisibleEntries,
} from "@/models/chartEntries";
import { getChartLayout, getTileSize, TILE_GAP } from "@/models/chartLayout";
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

// En dessous, la barre du mode édition n'a pas la place d'écrire ses actions
const LABELS_MIN_WIDTH = 790;
const page = ref(null);
const isWide = useMinWidth(page, LABELS_MIN_WIDTH);

// Hauteur que la barre du mode édition prend aux tuiles : elle ne doit pas changer leur disposition
const EDIT_ROOM = 80;
const gridBox = ref(null);
const gridSize = useElementSize(gridBox);

const listSummary = ref([]);
// Ordre des tuiles pendant qu'on en déplace une, avant qu'elle soit posée
const dragOrder = ref(null);
const editMode = ref(false);
const showMergeModal = ref(false);

const hasMetrics = computed(() => Object.keys(system.metrics).length > 0);

const isDashboard = computed(() => user.settings.chartDashboard);

const tiles = computed(() => {
  const list = listSummary.value.map(({ id }) => ({
    id,
    ...getTileSize(user.settings.chartsSizes, id),
  }));

  return dragOrder.value ? _.sortBy(list, ({ id }) => dragOrder.value.indexOf(id)) : list;
});

const layout = computed(() =>
  getChartLayout(tiles.value, {
    columns: user.settings.chartColumns ?? 2,
    width: gridSize.width,
    height: isDashboard.value ? gridSize.height + (editMode.value ? EDIT_ROOM : 0) : undefined,
  })
);

const maxColumns = computed(() => Math.max(user.settings.chartColumns ?? 2, layout.value.columns));

const gridStyle = computed(() => ({
  "--tile-gap": `${TILE_GAP}px`,
  "grid-template-columns": `repeat(${layout.value.tracks}, minmax(0, 1fr))`,
  "grid-template-rows": isDashboard.value
    ? `repeat(${layout.value.rows}, minmax(0, 1fr))`
    : undefined,
}));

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

function getFormatedStyle({ id }, index) {
  return {
    "transition-delay": index * 0.05 + "s",
    "grid-area": layout.value.areas[id],
  };
}

function setTileSize(id, size) {
  user.settings.chartsSizes[id] = size;
}

/**
 * La place de chaque tuile est calculée, pas déduite de l'ordre du DOM : SortableJS ne montrerait
 * rien avant la fin du déplacement. Les styles sont posés tout de suite, sans attendre Vue, car il
 * mesure les tuiles juste après cet événement pour les animer.
 */
function previewChartsOrder({ to }) {
  const elements = [...to.children];

  dragOrder.value = _.uniq(elements.map(element => element.dataset.id));
  elements.forEach(element => {
    element.style.gridArea = layout.value.areas[element.dataset.id];
  });
}

function toggleEditMode() {
  editMode.value = !editMode.value;
}

async function updateChartsOrder() {
  dragOrder.value = null;
  user.settings.chartsOrder = {};

  listSummary.value.forEach((item, index) => {
    user.settings.chartsOrder[item.id] = index;
  });
}

function resetChartsLayout() {
  user.settings.chartsOrder = {};
  user.settings.chartsSizes = {};
  setSummary();
  editMode.value = false;
}

const editActions = computed(() => [
  { icon: "layers-linked", label: t("charts.merge"), run: () => (showMergeModal.value = true) },
  { icon: "rotate-2", label: t("charts.resetLayout"), run: resetChartsLayout },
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
  <app-page ref="page" :class="{ 'is-editing': editMode }" :fixed="isDashboard">
    <app-spin :show="!hasMetrics" class="graph-spin">
      <div ref="gridBox" class="graph-box">
        <vue-draggable
          ref="draggableListRef"
          v-model="listSummary"
          :animation="300"
          :disabled="!editMode"
          class="graph-box"
          target=".sort-target"
          @change="previewChartsOrder"
          @end="dragOrder = null"
          @update="updateChartsOrder()">
          <transition-group
            :class="{ 'is-dashboard': isDashboard && listSummary.length }"
            :style="gridStyle"
            class="graph-grid sort-target"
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
              :data-id="item.id"
              :description="item.description"
              :edit-mode="editMode"
              :fill="isDashboard"
              :icon="item.icon"
              :machine="item.machine"
              :max="item.max"
              :max-columns="maxColumns"
              :merged-graphs="item.mergedGraphs"
              :min="item.min"
              :size="getTileSize(user.settings.chartsSizes, item.id)"
              :style="getFormatedStyle(item, index)"
              :title="item.title"
              :unit="item.unit"
              class="graph-item"
              @edit-orders="toggleEditMode()"
              @hide="hideChart(item)"
              @update:size="setTileSize(item.id, $event)" />
          </transition-group>
        </vue-draggable>
      </div>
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
// L'écart entre colonnes est une marge des tuiles : les pistes de la grille sont plus fines qu'une
// colonne et compteraient chacune leur écart (voir models/chartLayout.js)
.graph-grid
  display: grid
  row-gap: var(--tile-gap)
  margin-inline: calc(var(--tile-gap) / -2)
  min-height: 5em

  &.is-dashboard
    height: 100%

.graph-item
  width: auto
  min-width: 0
  margin-inline: calc(var(--tile-gap) / 2)

.is-fixed
  .graph-spin
    flex: 1
    min-height: 0

    :deep(> .n-spin-content)
      height: 100%

  .graph-box
    height: 100%

// La dernière rangée peut remonter au-dessus de la barre
.is-editing
  padding-bottom: 80px

  &.is-fixed
    padding-bottom: calc(1em + v-bind(EDIT_ROOM) * 1px)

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
