<script setup>
import { getUnitLabel } from "@/appUtils";
import SButton from "@/components/c/sButton.vue";
import SCard from "@/components/c/sCard.vue";
import SFlex from "@/components/c/sFlex.vue";
import SGrid from "@/components/c/sGrid.vue";
import SGridItem from "@/components/c/sGridItem.vue";
import SModal from "@/components/c/sModal.vue";
import SSelect from "@/components/c/sSelect.vue";
import SText from "@/components/c/sText.vue";
import _ from "lodash";
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { REMOTE_ORDER } from "@/models/remoteEntries";
import { getActiveMerges, getChartEntries, getMergeableEntries } from "@/models/chartEntries";
import { useUserStore } from "@/stores/user";
import { useRemoteStore } from "@/stores/remote";
import { useSystemStore } from "@/stores/system";
import AppScrollLayout from "@/components/Layouts/AppScrollLayout.vue";

const showModel = defineModel("show", {
  type: Boolean,
  default: false,
});
defineEmits({
  validate: () => true,
});

const user = useUserStore();
const system = useSystemStore();
const remote = useRemoteStore();
const { t } = useI18n();

// Mêmes graphiques que l'accueil (GraphSummary.vue) : on ne propose que les tuiles affichées
// dont la valeur est remontée
const entries = computed(() =>
  getMergeableEntries(
    [...getChartEntries(system.metrics), ...remote.entries],
    user.settings.chartsHidden
  )
);
const activeMerges = computed(() => getActiveMerges(user.settings.chartsMerged, entries.value));

const listSummary = computed(() => {
  const list = entries.value.map(({ id, titleKey, description, unit, machine }) => ({
    id,
    title: t(`charts.titles.${titleKey}`),
    description: machine ? `${description} · ${machine.name}` : description,
    unit,
    order: user.settings.chartsOrder[id] ?? (machine ? REMOTE_ORDER : 0),
    disabled: isEntryDisabled(id),
  }));

  return _.sortBy(list, "order");
});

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
  <s-modal
    v-model:show="showModel"
    :content-style="{ overflow: 'auto', padding: '0' }"
    :style="{ width: '75vw' }"
    preset="card"
    size="small"
    :title="t('charts.mergeTitle')">
    <template #default>
      <app-scroll-layout :style="{ height: '75vh' }" color="var(--n-color-modal)">
        <s-flex class="sb-scrollbar-overlaping">
          <s-grid :cols="user.settings.chartColumns" x-gap="12" y-gap="12">
            <s-grid-item v-for="item in listSummary" :key="item.id">
              <s-card :class="{ disabled: item.disabled }" size="small">
                <template #header>
                  <s-text :delete="item.disabled">{{ item.title }} {{ item.description }}</s-text>
                </template>
                <template #header-extra>
                  {{ getUnitLabel(item.unit) }}
                </template>
                <template #default>
                  <s-select
                    :disabled="item.disabled"
                    :options="getSameUnitEntry(item.unit, item.id)"
                    :value="getSelectValues(item.id)"
                    multiple
                    @update:value="onEntrySelected(item.id, $event)" />
                </template>
              </s-card>
            </s-grid-item>
          </s-grid>
        </s-flex>
      </app-scroll-layout>
    </template>
    <template #action>
      <s-flex justify="end">
        <s-button @click="user.settings.chartsMerged = {}">{{ t("common.reset") }}</s-button>
        <s-button type="primary" @click="onModalConfirm()">{{ t("common.validate") }}</s-button>
      </s-flex>
    </template>
  </s-modal>
</template>

<style lang="sass" scoped>
.disabled
  opacity: 0.5
</style>
