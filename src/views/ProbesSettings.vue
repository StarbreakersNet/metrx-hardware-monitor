<script setup>
import { isIntelMac } from "@/api/app";
import { formatValue } from "@/appUtils";
import AppMasonry from "@/components/AppMasonry.vue";
import AppSpin from "@/components/AppSpin.vue";
import SButton from "@/components/c/sButton.vue";
import SCard from "@/components/c/sCard.vue";
import SCheckbox from "@/components/c/sCheckbox.vue";
import SEmpty from "@/components/c/sEmpty.vue";
import SFlex from "@/components/c/sFlex.vue";
import SList from "@/components/c/sList.vue";
import SListItem from "@/components/c/sListItem.vue";
import SPopconfirm from "@/components/c/sPopconfirm.vue";
import SSwitch from "@/components/c/sSwitch.vue";
import STab from "@/components/c/sTab.vue";
import STabs from "@/components/c/sTabs.vue";
import STag from "@/components/c/sTag.vue";
import SText from "@/components/c/sText.vue";
import STooltip from "@/components/c/sTooltip.vue";
import AppPage from "@/components/Layouts/AppPage.vue";
import AppScrollLayout from "@/components/Layouts/AppScrollLayout.vue";
import AddMachineModal from "@/components/Remote/AddMachineModal.vue";
import MachineColorPicker from "@/components/Remote/MachineColorPicker.vue";
import MachineIcon from "@/components/Remote/MachineIcon.vue";
import AppHelp from "@/components/Utils/AppHelp.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useMinWidth } from "@/composables/useMinWidth";
import { getChartEntries, isEntryHidden } from "@/models/chartEntries";
import { getPlatformIcon, getPlatformName } from "@/models/platforms";
import { getMachineId, isRemoteIntelMac } from "@/models/remoteEntries";
import { UNITS } from "@/models/units";
import { useRemoteStore } from "@/stores/remote";
import { useSystemStore } from "@/stores/system";
import { useUserStore } from "@/stores/user";
import { useMessage } from "naive-ui";
import { computed, onActivated, onDeactivated, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

const user = useUserStore();
const system = useSystemStore();
const remote = useRemoteStore();
const message = useMessage();
const { t } = useI18n();

const LOCAL = "local";

// Machines sur le côté quand la page est assez large, au-dessus sinon, comme dans Données
const SIDE_TABS_MIN_WIDTH = 860;
const box = ref(null);
const isWide = useMinWidth(box, SIDE_TABS_MIN_WIDTH);

const tab = ref(LOCAL);
const isActive = ref(false);
const showAddModal = ref(false);
const machine = computed(() => remote.machines.find(({ id }) => id === tab.value) ?? null);
const isOffline = computed(() => Boolean(machine.value) && machine.value.status !== "online");
const sharesNothing = computed(() => Boolean(machine.value) && remote.sharesNothing(machine.value));
const canShare = computed(() => !machine.value && remote.state.sharing.enabled);

onActivated(() => (isActive.value = true));
onDeactivated(() => (isActive.value = false));

// La page montre la valeur de chaque tuile, masquée ou non : toutes les sources de la machine
// affichée sont collectées
watch([isActive, machine], () => {
  if (isActive.value && !machine.value) {
    system.requestFullCollection("probes");
  } else {
    system.releaseFullCollection("probes");
  }
  remote.openMachine("probes", isActive.value ? machine.value?.id : null);
});

const entries = computed(() =>
  machine.value ? remote.entriesByMachine[machine.value.id] : getChartEntries(system.metrics)
);

function onMachineAdded(id) {
  tab.value = id;
  message.success(t("remote.added"));
}

async function forgetMachine({ id }) {
  tab.value = LOCAL;
  await remote.forget(id);
}

function isHidden(entry) {
  return isEntryHidden(entry, user.settings);
}

function setVisible(entry, visible) {
  if (!entry.machine) {
    user.settings.chartsSettled[entry.id] = true;
  }
  if (visible) {
    delete user.settings.chartsHidden[entry.id];
  } else {
    user.settings.chartsHidden[entry.id] = true;
  }
}

function isShared(entry) {
  return !isHidden(entry) && !user.settings.chartsUnshared[entry.id];
}

function setShared(entry, shared) {
  if (shared) {
    delete user.settings.chartsUnshared[entry.id];
  } else {
    user.settings.chartsUnshared[entry.id] = true;
  }
}

function getGroupTitle(entry) {
  if (entry.group.startsWith("gpu")) {
    return [entry.description, entry.groupLabel].filter(Boolean).join(" · ");
  }
  return t(`probes.groups.${entry.group}`);
}

function getValue(entry) {
  if (entry.value === null) {
    return "—";
  }
  return formatValue({
    value: entry.value,
    unit: entry.unit,
    showUnit: true,
    precision: [UNITS.PERCENT, UNITS.CELSIUS].includes(entry.unit) ? 0 : 2,
  });
}

function getNote(entry) {
  // macos-smc, qui mesure la fréquence, ne marche que sur Apple Silicon
  const isNominalClock = machine.value
    ? isRemoteIntelMac(machine.value, remote.metrics[machine.value.id])
    : isIntelMac;

  if (entry.titleKey === "clock" && entry.group === "cpu" && isNominalClock) {
    return t("stats.notes.nominalClock");
  }
  return "";
}

const groups = computed(() => {
  const list = [];

  entries.value.forEach(entry => {
    let group = list.find(item => item.id === entry.group);

    if (!group) {
      group = { id: entry.group, title: getGroupTitle(entry), rows: [] };
      list.push(group);
    }
    group.rows.push({
      entry,
      title: t(`charts.titles.${entry.titleKey}`),
      source: `si.${entry.source}()`,
      value: entry.available ? getValue(entry) : "",
      note: getNote(entry),
      hidden: isHidden(entry),
      shared: isShared(entry),
    });
  });

  return list.map(group => {
    const shown = group.rows.filter(row => !row.hidden).length;

    return {
      ...group,
      shown,
      summary: t("probes.groupSummary", { shown, total: group.rows.length }),
    };
  });
});

/** Affiche ou masque d'un coup toutes les tuiles d'un groupe (ex. un GPU virtuel sans mesures) */
function setGroupVisible(group, visible) {
  group.rows.forEach(row => setVisible(row.entry, visible));
}

const hiddenCount = computed(() => entries.value.filter(isHidden).length);

const counters = computed(() => {
  return [
    { key: "shown", value: entries.value.length - hiddenCount.value },
    { key: "shared", value: entries.value.filter(isShared).length },
    { key: "hidden", value: hiddenCount.value },
    {
      key: "unavailable",
      value: entries.value.filter(entry => !entry.available).length,
      warning: true,
    },
  ].filter(({ key }) => key !== "shared" || canShare.value);
});

const visibleUnavailable = computed(() =>
  entries.value.filter(entry => !entry.available && !isHidden(entry))
);

function hideUnavailable() {
  visibleUnavailable.value.forEach(entry => setVisible(entry, false));
}

function showAll() {
  const machineId = machine.value?.id ?? null;

  // Y compris les tuiles que la machine ne remonte plus (GPU retiré…)
  Object.keys(user.settings.chartsHidden)
    .filter(id => getMachineId(id) === machineId)
    .forEach(id => delete user.settings.chartsHidden[id]);
  entries.value.forEach(entry => setVisible(entry, true));
}
</script>

<template>
  <app-page filled>
    <s-flex
      ref="box"
      :class="{ 'is-wide': isWide }"
      :size="isWide ? 16 : 12"
      :vertical="!isWide"
      :wrap="false"
      class="probes-box">
      <s-tabs
        v-if="remote.machines.length"
        v-model:value="tab"
        :aria-label="t('probes.machines')"
        :placement="isWide ? 'left' : 'top'"
        class="machine-tabs"
        type="line">
        <s-tab :name="LOCAL">
          <s-flex :size="8" :wrap="false" align="center">
            <app-icon name="device-desktop" />
            {{ t("probes.thisMachine") }}
          </s-flex>
        </s-tab>
        <s-tab v-for="item in remote.machines" :key="item.id" :name="item.id">
          <s-flex :size="8" :wrap="false" align="center">
            <machine-icon :machine="item" :online="item.status === 'online'" />
            {{ item.name }}
          </s-flex>
        </s-tab>
      </s-tabs>

      <s-flex :size="0" class="probes-content" vertical>
        <s-flex :size="8" align="center">
          <s-flex :size="[16, 0]" class="counters">
            <span v-for="counter in counters" :key="counter.key">
              <s-text
                :type="counter.warning && counter.value ? 'warning' : 'default'"
                class="mx-figure">
                {{ counter.value }}
              </s-text>
              <s-text depth="3">{{ t(`probes.counters.${counter.key}`, counter.value) }}</s-text>
            </span>
          </s-flex>
          <s-flex :size="8" align="center">
            <s-flex :size="8" :wrap="false" align="center" class="keys" tag="label">
              <s-switch v-model:value="user.settings.showProbesKeys" size="small" />
              {{ t("stats.keys") }}
            </s-flex>
            <s-button :disabled="!visibleUnavailable.length" @click="hideUnavailable()">
              <template #icon>
                <app-icon name="eye-off" />
              </template>
              {{ t("probes.hideUnavailable") }}
            </s-button>
            <s-button :disabled="!hiddenCount" @click="showAll()">
              <template #icon>
                <app-icon name="eye" />
              </template>
              {{ t("probes.showAll") }}
            </s-button>
            <s-button v-if="!machine" @click="showAddModal = true">
              <template #icon>
                <app-icon name="access-point" />
              </template>
              {{ t("remote.add.button") }}
            </s-button>
            <app-help>
              <s-flex vertical>
                <span>{{ t("probes.description") }}</span>
                <span>{{ t("probes.collectionInfo") }}</span>
                <span v-if="canShare">{{ t("probes.sharingInfo") }}</span>
              </s-flex>
            </app-help>
          </s-flex>
        </s-flex>

        <s-flex v-if="machine" :size="12" :wrap="false" align="center" class="machine-bar">
          <app-icon :name="getPlatformIcon(machine.platform)" size="1.5em" />
          <s-flex :size="0" class="machine-name" vertical>
            <s-text strong>{{ machine.name }}</s-text>
            <s-text depth="3">
              {{ getPlatformName(machine.platform) }} · {{ machine.address }}
            </s-text>
          </s-flex>
          <s-tag :type="machine.status === 'online' ? 'primary' : 'warning'" size="small">
            {{ t(`remote.status.${machine.status}`) }}
          </s-tag>
          <machine-color-picker :machine="machine" />
          <s-popconfirm
            :negative-button-props="{ secondary: true }"
            :positive-button-props="{ type: 'error' }"
            @positive-click="forgetMachine(machine)">
            <template #trigger>
              <s-button size="small">{{ t("remote.forget") }}</s-button>
            </template>
            {{ t("remote.forgetConfirm", { name: machine.name }) }}
          </s-popconfirm>
        </s-flex>

        <app-scroll-layout class="page-scroll">
          <s-empty
            v-if="sharesNothing"
            :description="t('remote.sharesNothing')"
            class="nothing-shared">
            <template #icon>
              <app-icon name="access-point" />
            </template>
          </s-empty>
          <app-spin v-else :show="!groups.length && !isOffline">
            <app-masonry :items="groups" :max-columns="3" :min-column-width="360">
              <template #default="{ item: group }">
                <s-card :title="group.title" class="group-card" size="small">
                  <template #header-extra>
                    <s-flex :wrap="false" align="center">
                      <s-text depth="3">{{ group.summary }}</s-text>
                      <s-switch
                        :aria-label="t('probes.groupSwitchLabel', { group: group.title })"
                        :value="group.shown > 0"
                        @update:value="setGroupVisible(group, $event)" />
                    </s-flex>
                  </template>
                  <s-list>
                    <s-list-item v-for="row in group.rows" :key="row.entry.id">
                      <s-flex :class="{ 'row-hidden': row.hidden }" :size="[8, 0]" align="center">
                        <s-text strong>{{ row.title }}</s-text>
                        <s-text
                          v-if="user.settings.showProbesKeys"
                          class="row-source"
                          code
                          depth="3">
                          {{ row.source }}
                        </s-text>
                      </s-flex>
                      <template #suffix>
                        <s-flex :wrap="false" align="center">
                          <s-tag v-if="row.hidden && row.entry.available" size="small">
                            {{ t("probes.hiddenTag") }}
                          </s-tag>
                          <s-flex
                            :class="{ 'row-hidden': row.hidden }"
                            :size="2"
                            align="end"
                            class="row-value"
                            vertical>
                            <s-text v-if="row.entry.available" strong>{{ row.value }}</s-text>
                            <s-tag v-else size="small" type="warning">
                              {{ t("charts.unavailable.tag") }}
                            </s-tag>
                            <s-text v-if="row.note" class="row-note" type="info">
                              {{ row.note }}
                            </s-text>
                          </s-flex>
                          <div v-if="canShare" class="row-share">
                            <s-tooltip v-if="!row.hidden">
                              <template #trigger>
                                <s-checkbox
                                  :aria-label="
                                    t('probes.shareLabel', { name: row.title, group: group.title })
                                  "
                                  :checked="row.shared"
                                  @update:checked="setShared(row.entry, $event)">
                                  <app-icon
                                    :name="row.shared ? 'access-point' : 'access-point-off'" />
                                </s-checkbox>
                              </template>
                              {{ t(row.shared ? "probes.shared" : "probes.notShared") }}
                            </s-tooltip>
                          </div>
                          <s-switch
                            :aria-label="
                              t('probes.switchLabel', { name: row.title, group: group.title })
                            "
                            :value="!row.hidden"
                            @update:value="setVisible(row.entry, $event)" />
                        </s-flex>
                      </template>
                    </s-list-item>
                  </s-list>
                </s-card>
              </template>
            </app-masonry>
          </app-spin>
        </app-scroll-layout>
      </s-flex>
    </s-flex>
    <add-machine-modal v-model:show="showAddModal" @added="onMachineAdded($event)" />
  </app-page>
</template>

<style lang="sass" scoped>
.probes-box
  flex: 1
  min-height: 0

.machine-tabs
  flex-shrink: 0

.is-wide .machine-tabs
  width: auto
  max-width: 16em

.probes-content
  flex: 1
  min-width: 0
  min-height: 0

.machine-bar
  padding: 10px 0 2px

.machine-name
  margin-right: auto
  min-width: 0

.counters
  margin-right: auto

  .mx-figure
    margin-right: 6px
    font-size: 1.3em

.keys
  margin-right: 8px

.group-card :deep(.n-list-item)
  min-height: 40px
  padding: 4px 0
  box-sizing: border-box

// Masquée : la mesure reste visible pour aider à choisir, mais en retrait
.row-hidden
  opacity: .55

// Le suffixe (valeur + interrupteur) garde sa largeur : c'est le libellé qui passe à la ligne
:deep(.n-list-item__suffix)
  flex-shrink: 0

.row-source
  font-size: .75em

.row-value
  text-align: right
  font-variant-numeric: tabular-nums
  white-space: nowrap

// Gardée pour une tuile masquée : les valeurs restent alignées
.row-share
  width: 46px

  :deep(.n-checkbox__label)
    display: flex
    padding: 0 0 0 6px

.nothing-shared
  margin-top: 60px

.row-note
  font-size: .8em
</style>
