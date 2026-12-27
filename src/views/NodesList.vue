<script setup>
import AppSpin from "@/components/AppSpin.vue";
import SButton from "@/components/c/sButton.vue";
import SEmpty from "@/components/c/sEmpty.vue";
import SFlex from "@/components/c/sFlex.vue";
import SInput from "@/components/c/sInput.vue";
import SRadioButton from "@/components/c/sRadioButton.vue";
import SRadioGroup from "@/components/c/sRadioGroup.vue";
import SSwitch from "@/components/c/sSwitch.vue";
import STab from "@/components/c/sTab.vue";
import STabs from "@/components/c/sTabs.vue";
import SText from "@/components/c/sText.vue";
import STooltip from "@/components/c/sTooltip.vue";
import AppPage from "@/components/Layouts/AppPage.vue";
import AppScrollLayout from "@/components/Layouts/AppScrollLayout.vue";
import StatsDetailedView from "@/components/Stats/StatsDetailedView.vue";
import StatsSummaryView from "@/components/Stats/StatsSummaryView.vue";
import StatsTableView from "@/components/Stats/StatsTableView.vue";
import AppHelp from "@/components/Utils/AppHelp.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useMinWidth } from "@/composables/useMinWidth";
import { COMPONENTS, getStatSections, getStatSummary } from "@/models/metricSources";
import { useSystemStore } from "@/stores/system";
import { useUserStore } from "@/stores/user";
import { useMessage } from "naive-ui";
import { computed, onActivated, onDeactivated, ref } from "vue";
import { useI18n } from "vue-i18n";

const system = useSystemStore();
const user = useUserStore();
const message = useMessage();
const { t, locale } = useI18n();

const VIEWS = [
  { value: "summary", icon: "list" },
  { value: "table", icon: "table" },
  { value: "detailed", icon: "layout-grid" },
];

// Composants sur le côté quand la page est assez large, au-dessus sinon, comme dans Paramètres
const SIDE_TABS_MIN_WIDTH = 860;
const box = ref(null);
const isWide = useMinWidth(box, SIDE_TABS_MIN_WIDTH);
// En dessous, le tableau n'a pas la place d'une colonne pour les clés
const isRoomy = useMinWidth(box, 640);

const query = ref("");
const component = ref("all");

// La page montre tout ce que remonte la lib : toutes les sources sont collectées tant qu'elle est
// ouverte (les infos statiques du processeur sont lues au démarrage, avec les données statiques)
onActivated(() => system.requestFullCollection("nodes"));
onDeactivated(() => system.releaseFullCollection("nodes"));

// `locale` : les libellés et les formats de nombre suivent la langue
const summary = computed(() => locale.value && getStatSummary(system.metrics, system.info));
const sections = computed(() => locale.value && getStatSections(system.metrics, system.info));
const searchText = computed(() => query.value.trim().toLowerCase());

function matches(row) {
  return (
    !searchText.value ||
    [row.label, row.key, row.value].join(" ").toLowerCase().includes(searchText.value)
  );
}

function filterItems(items, selected = component.value) {
  return items
    .filter(item => selected === "all" || item.component === selected)
    .map(item => ({ ...item, rows: item.rows.filter(matches) }))
    .filter(item => item.rows.length);
}

const filteredSummary = computed(() => filterItems(summary.value));
const filteredSections = computed(() => filterItems(sections.value));
const view = computed({
  get: () => user.settings.statsView,
  set: value => (user.settings.statsView = value),
});

function countRows(items, selected) {
  return filterItems(items, selected).reduce((total, item) => total + item.rows.length, 0);
}

const chips = computed(() => {
  const items = view.value === "summary" ? summary.value : sections.value;

  return ["all", ...COMPONENTS]
    .filter(key => key === "all" || items.some(item => item.component === key))
    .map(key => ({
      key,
      icon: items.find(item => item.component === key)?.icon ?? "layout-grid",
      count: countRows(items, key),
    }));
});

// Nombre de valeurs de la vue détaillée par composant (bouton « Détails » de la synthèse)
const detailCounts = computed(() =>
  Object.fromEntries(
    COMPONENTS.map(key => [
      key,
      sections.value
        .filter(section => section.component === key)
        .reduce((total, section) => total + section.rows.length, 0),
    ])
  )
);

const noResult = computed(() => {
  const items = view.value === "summary" ? filteredSummary.value : filteredSections.value;

  return summary.value.length > 0 && items.length === 0;
});

function openDetails(selected) {
  component.value = selected;
  view.value = "detailed";
}

async function copyJson() {
  const json = JSON.stringify({ cpu: system.info.cpu, ...system.metrics }, null, 2);

  try {
    await navigator.clipboard.writeText(json);
    message.success(t("stats.copied"));
  } catch (error) {
    message.error(t("stats.copyFailed"));
    console.error(error);
  }
}
</script>

<template>
  <app-page filled>
    <div ref="box" :class="{ 'is-wide': isWide }" class="data-box">
      <s-tabs
        v-model:value="component"
        :aria-label="t('stats.filters')"
        :placement="isWide ? 'left' : 'top'"
        class="data-tabs"
        type="line">
        <s-tab v-for="chip in chips" :key="chip.key" :name="chip.key">
          <s-flex :size="8" :wrap="false" align="center">
            <app-icon v-if="isWide" :name="chip.icon" />
            {{ chip.key === "all" ? t("stats.all") : t(`stats.components.${chip.key}`) }}
            <s-text class="tab-count" depth="3">{{ chip.count }}</s-text>
          </s-flex>
        </s-tab>
      </s-tabs>

      <div class="data-content">
        <div class="page-bar">
          <s-radio-group v-model:value="view" :aria-label="t('stats.views.label')" class="views">
            <s-radio-button
              v-for="item in VIEWS"
              :key="item.value"
              :title="t(`stats.views.${item.value}`)"
              :value="item.value">
              <s-flex :size="6" :wrap="false" align="center" class="view-option">
                <app-icon :name="item.icon" size="1.1em" />
                <span class="bar-label">{{ t(`stats.views.${item.value}`) }}</span>
              </s-flex>
            </s-radio-button>
          </s-radio-group>
          <s-input
            v-model:value="query"
            :placeholder="t('stats.searchPlaceholder')"
            class="search"
            clearable>
            <template #prefix>
              <app-icon name="search" />
            </template>
          </s-input>
          <s-flex :size="8" :wrap="false" align="center" tag="label">
            <s-switch v-model:value="user.settings.statsShowKeys" size="small" />
            {{ t("stats.keys") }}
          </s-flex>
          <s-tooltip>
            <template #trigger>
              <s-button :aria-label="t('stats.copyJson')" @click="copyJson()">
                <template #icon>
                  <app-icon name="copy" />
                </template>
              </s-button>
            </template>
            {{ t("stats.copyJson") }}
          </s-tooltip>
          <app-help>{{ t("stats.description") }}</app-help>
        </div>

        <stats-table-view
          v-if="view === 'table' && filteredSections.length"
          :compact="!isRoomy"
          :sections="filteredSections"
          :show-keys="user.settings.statsShowKeys"
          class="data-table" />
        <app-scroll-layout v-else class="page-scroll">
          <app-spin :show="!summary.length">
            <s-empty
              v-if="noResult"
              :description="t('stats.noResult', { query })"
              class="no-result" />
            <stats-summary-view
              v-else-if="view === 'summary'"
              :detail-counts="detailCounts"
              :groups="filteredSummary"
              :show-keys="user.settings.statsShowKeys"
              @details="openDetails($event)" />
            <stats-detailed-view
              v-else
              :searching="Boolean(searchText)"
              :sections="filteredSections"
              :show-keys="user.settings.statsShowKeys" />
          </app-spin>
        </app-scroll-layout>
      </div>
    </div>
  </app-page>
</template>

<style lang="sass" scoped>
.data-box
  display: flex
  flex-direction: column
  gap: 12px
  flex: 1
  min-height: 0

  &.is-wide
    flex-direction: row
    gap: 16px

.data-tabs
  flex-shrink: 0

.is-wide .data-tabs
  width: auto

.tab-count
  margin-left: auto
  font-variant-numeric: tabular-nums

.data-content
  display: flex
  flex-direction: column
  flex: 1
  min-width: 0
  min-height: 0

.page-bar
  display: flex
  align-items: center
  gap: 12px

.views
  flex-shrink: 0

.view-option
  height: 34px

.search
  flex: 1
  min-width: 0

.data-table
  flex: 1
  min-height: 0
  padding: 12px 0 1em

.no-result
  padding: 3em 0

@container window (max-width: 720px)
  .data-tabs
    --n-tab-gap: 20px !important

  .page-bar
    gap: 8px

  .bar-label
    display: none
</style>
