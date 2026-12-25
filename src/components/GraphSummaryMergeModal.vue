<script setup>
import { getUnitLabel, getValueUnit } from "@/appUtils";
import _ from "lodash";
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { getActiveMerges, getChartEntries, getMergeableEntries } from "@/models/chartEntries";
import { useUserStore } from "@/stores/user";
import { useSystemStore } from "@/stores/system";
import AppScrollLayout from "@/components/Layouts/AppScrollLayout.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { UNITS } from "@/models/units";

const showModel = defineModel("show", {
  type: Boolean,
  default: false,
});
defineEmits({
  validate: () => true,
});

const user = useUserStore();
const system = useSystemStore();
const { t } = useI18n();

// Mêmes graphiques que l'accueil (GraphSummary.vue) : on ne propose que les tuiles affichées
// dont la valeur est remontée
const entries = computed(() =>
  getMergeableEntries(getChartEntries(system.metrics), user.settings.chartsHidden)
);
const activeMerges = computed(() => getActiveMerges(user.settings.chartsMerged, entries.value));

const listSummary = computed(() => {
  const list = entries.value.map(({ id, titleKey, description, unit, icon }) => ({
    id,
    icon,
    title: t(`charts.titles.${titleKey}`),
    description,
    unit,
    order: user.settings.chartsOrder[id] ?? 0,
    disabled: isEntryDisabled(id),
  }));

  return _.sortBy(list, "order");
});

/** Seuls les graphiques de même unité se fusionnent : une section par unité */
const unitGroups = computed(() =>
  Object.entries(_.groupBy(listSummary.value, "unit"))
    .filter(([, items]) => items.length > 1)
    .map(([unit, items]) => ({ unit, items }))
);

// « En Go », « En GHz » : l'unité lue sur les tuiles, pas l'octet ni le hertz
function getGroupUnit(unit) {
  return [UNITS.BYTES, UNITS.HERTZ].includes(unit)
    ? getValueUnit(2 ** 33, unit)
    : getUnitLabel(unit);
}

function isEntryDisabled(id) {
  return Object.entries(activeMerges.value).some(([graphId, mergedIds]) => {
    return mergedIds.includes(id) && graphId !== id;
  });
}

function isOptionDisabled(entryId, currentGraphId) {
  const isMergedInOtherGraph = Object.entries(activeMerges.value).some(([graphId, mergedIds]) => {
    return mergedIds.includes(entryId) && graphId !== currentGraphId;
  });

  const hasMergedGraphs = activeMerges.value[entryId]?.length > 0;

  return isMergedInOtherGraph || hasMergedGraphs;
}

function getSameUnitEntry(unit, excludeId) {
  return _.sortBy(listSummary.value, "order")
    .filter(entry => entry.unit === unit && entry.id !== excludeId)
    .map(entry => ({
      label: `${entry.title} ${entry.description}`,
      value: entry.id,
      disabled: isOptionDisabled(entry.id, excludeId),
    }));
}

function onEntrySelected(id, event) {
  user.settings.chartsMerged[id] = event;
}

function onModalConfirm() {
  showModel.value = false;
}

function getSelectValues(id) {
  return activeMerges.value[id] ?? [];
}
</script>

<template>
  <n-modal
    v-model:show="showModel"
    :content-style="{ overflow: 'auto', padding: '0' }"
    :style="{ width: 'min(680px, 90vw)' }"
    preset="card"
    size="small"
    :title="t('charts.mergeTitle')">
    <template #default>
      <app-scroll-layout :style="{ height: 'min(480px, 60vh)' }" color="var(--n-color-modal)">
        <div class="sb-scrollbar-overlaping">
          <n-text depth="3">{{ t("charts.mergeHint") }}</n-text>
          <section v-for="group in unitGroups" :key="group.unit">
            <h2>{{ t("charts.mergeUnit", { unit: getGroupUnit(group.unit) }) }}</h2>
            <div
              v-for="item in group.items"
              :key="item.id"
              :class="{ disabled: item.disabled }"
              class="merge-row">
              <app-icon :name="item.icon" />
              <n-text :delete="item.disabled">
                <strong>{{ item.description }}</strong>
                {{ item.title }}
              </n-text>
              <n-select
                :disabled="item.disabled"
                :options="getSameUnitEntry(item.unit, item.id)"
                :placeholder="t(item.disabled ? 'charts.alreadyMerged' : 'charts.mergeWith')"
                :value="getSelectValues(item.id)"
                multiple
                size="small"
                @update:value="onEntrySelected(item.id, $event)" />
            </div>
          </section>
        </div>
      </app-scroll-layout>
    </template>
    <template #action>
      <n-flex justify="end">
        <n-button @click="user.settings.chartsMerged = {}">{{ t("common.reset") }}</n-button>
        <n-button type="primary" @click="onModalConfirm()">{{ t("common.validate") }}</n-button>
      </n-flex>
    </template>
  </n-modal>
</template>

<style lang="sass" scoped>
h2
  margin: 16px 0 4px
  font-size: 13px
  font-weight: 600
  color: var(--mx-muted)

.merge-row
  display: grid
  grid-template-columns: 20px minmax(0, 1fr) minmax(0, 1.2fr)
  align-items: center
  gap: 12px
  min-height: 44px
  border-top: 1px solid var(--mx-line)

  > svg
    color: var(--mx-muted)

.disabled
  opacity: 0.5
</style>
