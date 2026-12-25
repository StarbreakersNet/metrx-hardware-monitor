<script setup>
import { isIntelMac } from "@/api/app";
import { formatValue } from "@/appUtils";
import AppMasonry from "@/components/AppMasonry.vue";
import AppSpin from "@/components/AppSpin.vue";
import AppPage from "@/components/Layouts/AppPage.vue";
import StatsCardHeader from "@/components/Stats/StatsCardHeader.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { getChartEntries } from "@/models/chartEntries";
import { UNITS } from "@/models/units";
import { useSystemStore } from "@/stores/system";
import { useUserStore } from "@/stores/user";
import { computed, onActivated, onDeactivated } from "vue";
import { useI18n } from "vue-i18n";

const user = useUserStore();
const system = useSystemStore();
const { t } = useI18n();

// La page montre la valeur de chaque tuile, masquée ou non : toutes les sources sont collectées
onActivated(() => system.requestFullCollection("probes"));
onDeactivated(() => system.releaseFullCollection("probes"));

const entries = computed(() => getChartEntries(system.metrics));

function isHidden(entry) {
  return Boolean(user.settings.chartsHidden[entry.id]);
}

function setVisible(entry, visible) {
  if (visible) {
    delete user.settings.chartsHidden[entry.id];
  } else {
    user.settings.chartsHidden[entry.id] = true;
  }
}

function getGroupTitle(entry) {
  if (entry.group.startsWith("gpu")) {
    return [entry.description, entry.groupLabel].filter(Boolean).join(" · ");
  }
  return t(`probes.groups.${entry.group}`);
}

function getValue(entry) {
  return formatValue({
    value: entry.value,
    unit: entry.unit,
    showUnit: true,
    precision: [UNITS.PERCENT, UNITS.CELSIUS].includes(entry.unit) ? 0 : 2,
  });
}

function getNote(entry) {
  // macos-smc, qui mesure la fréquence, ne marche que sur Apple Silicon
  if (entry.id === "clock#cpu" && isIntelMac) {
    return t("stats.notes.nominalClock");
  }
  return "";
}

const GROUP_ICONS = { cpu: "cpu", gpu: "cpu-2", ram: "section-filled" };

const groups = computed(() => {
  const list = [];

  entries.value.forEach(entry => {
    let group = list.find(item => item.id === entry.group);

    if (!group) {
      group = {
        id: entry.group,
        icon: GROUP_ICONS[entry.group.split("#")[0]],
        title: getGroupTitle(entry),
        rows: [],
      };
      list.push(group);
    }
    group.rows.push({
      entry,
      title: t(`charts.titles.${entry.titleKey}`),
      icon: entry.icon,
      source: `si.${entry.source}()`,
      value: entry.available ? getValue(entry) : "",
      note: getNote(entry),
      hidden: isHidden(entry),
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

const counters = computed(() => {
  const hidden = entries.value.filter(isHidden).length;

  return [
    { key: "shown", value: entries.value.length - hidden },
    { key: "hidden", value: hidden },
    {
      key: "unavailable",
      value: entries.value.filter(entry => !entry.available).length,
      warning: true,
    },
  ];
});

const visibleUnavailable = computed(() =>
  entries.value.filter(entry => !entry.available && !isHidden(entry))
);

function hideUnavailable() {
  visibleUnavailable.value.forEach(entry => setVisible(entry, false));
}

function showAll() {
  user.settings.chartsHidden = {};
}
</script>

<template>
  <app-page :description="t('probes.description')" :title="t('probes.title')">
    <template #actions>
      <n-button :disabled="!visibleUnavailable.length" @click="hideUnavailable()">
        <template #icon>
          <app-icon name="eye-off" />
        </template>
        {{ t("probes.hideUnavailable") }}
      </n-button>
      <n-button :disabled="!counters[1].value" type="primary" @click="showAll()">
        <template #icon>
          <app-icon name="eye" />
        </template>
        {{ t("probes.showAll") }}
      </n-button>
    </template>

    <dl class="counters">
      <div v-for="counter in counters" :key="counter.key">
        <dt>{{ t(`probes.counters.${counter.key}`) }}</dt>
        <dd :class="{ warning: counter.warning && counter.value }" class="mx-figure">
          {{ counter.value }}
        </dd>
      </div>
    </dl>

    <n-alert type="info">
      <template #icon>
        <app-icon name="info-square-rounded" />
      </template>
      {{ t("probes.collectionInfo") }}
    </n-alert>

    <app-spin :show="!groups.length">
      <app-masonry :gap="12" :items="groups" :min-column-width="380">
        <template #default="{ item: group }">
          <n-card size="small">
            <template #header>
              <stats-card-header :icon="group.icon" :title="group.title">
                {{ group.summary }}
              </stats-card-header>
            </template>
            <template #header-extra>
              <n-switch
                :aria-label="t('probes.groupSwitchLabel', { group: group.title })"
                :round="false"
                :value="group.shown > 0"
                @update:value="setGroupVisible(group, $event)" />
            </template>
            <label v-for="row in group.rows" :key="row.entry.id" class="probe">
              <app-icon :class="{ 'row-hidden': row.hidden }" :name="row.icon" class="probe-icon" />
              <span :class="{ 'row-hidden': row.hidden }" class="probe-name">
                {{ row.title }}
                <span class="mx-code">{{ row.source }}</span>
              </span>
              <n-tag v-if="row.hidden" :bordered="false" size="small">
                {{ t("probes.hiddenTag") }}
              </n-tag>
              <n-flex
                :class="{ 'row-hidden': row.hidden }"
                :size="2"
                align="end"
                class="row-value"
                vertical>
                <n-text v-if="row.entry.available" strong>{{ row.value }}</n-text>
                <n-tag v-else :bordered="false" size="small" type="warning">
                  {{ t("charts.unavailable.tag") }}
                </n-tag>
                <n-text v-if="row.note" class="row-note" type="info">{{ row.note }}</n-text>
              </n-flex>
              <n-switch
                :aria-label="t('probes.switchLabel', { name: row.title, group: group.title })"
                :round="false"
                :value="!row.hidden"
                size="small"
                @update:value="setVisible(row.entry, $event)" />
            </label>
          </n-card>
        </template>
      </app-masonry>
    </app-spin>
  </app-page>
</template>

<style lang="sass" scoped>
.counters
  display: flex
  flex-wrap: wrap
  gap: 8px 32px
  margin: 0

  div
    display: flex
    flex-direction: row-reverse
    align-items: baseline
    gap: 8px

  dt
    color: var(--mx-muted)

  dd
    margin: 0
    font-size: 26px
    line-height: 1

    &.warning
      color: var(--mx-warning)

.probe
  display: flex
  align-items: center
  gap: 12px
  min-height: 44px
  border-top: 1px solid var(--mx-line)
  cursor: pointer

.probe-icon
  flex-shrink: 0
  color: var(--mx-muted)

.probe-name
  display: flex
  flex: 1
  flex-wrap: wrap
  align-items: baseline
  gap: 0 9px
  min-width: 0

// Masquée : la mesure reste visible pour aider à choisir, mais en retrait
.row-hidden
  opacity: .55

.row-value
  flex-shrink: 0
  text-align: right
  white-space: nowrap
  font-variant-numeric: tabular-nums

.row-note
  font-size: .8em
</style>
