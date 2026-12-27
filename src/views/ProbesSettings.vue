<script setup>
import { isIntelMac } from "@/api/app";
import { formatValue } from "@/appUtils";
import AppMasonry from "@/components/AppMasonry.vue";
import AppSpin from "@/components/AppSpin.vue";
import SButton from "@/components/c/sButton.vue";
import SCard from "@/components/c/sCard.vue";
import SFlex from "@/components/c/sFlex.vue";
import SList from "@/components/c/sList.vue";
import SListItem from "@/components/c/sListItem.vue";
import SSwitch from "@/components/c/sSwitch.vue";
import STag from "@/components/c/sTag.vue";
import SText from "@/components/c/sText.vue";
import AppPage from "@/components/Layouts/AppPage.vue";
import AppScrollLayout from "@/components/Layouts/AppScrollLayout.vue";
import AppHelp from "@/components/Utils/AppHelp.vue";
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
  <app-page filled>
    <div class="page-bar">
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
      <s-flex :size="8" :wrap="false" align="center">
        <s-button :disabled="!visibleUnavailable.length" @click="hideUnavailable()">
          <template #icon>
            <app-icon name="eye-off" />
          </template>
          {{ t("probes.hideUnavailable") }}
        </s-button>
        <s-button :disabled="!counters[1].value" @click="showAll()">
          <template #icon>
            <app-icon name="eye" />
          </template>
          {{ t("probes.showAll") }}
        </s-button>
        <app-help>
          <s-flex vertical>
            <span>{{ t("probes.description") }}</span>
            <span>{{ t("probes.collectionInfo") }}</span>
          </s-flex>
        </app-help>
      </s-flex>
    </div>

    <app-scroll-layout class="page-scroll">
      <app-spin :show="!groups.length">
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
                    <s-text class="row-source" code depth="3">{{ row.source }}</s-text>
                  </s-flex>
                  <template #suffix>
                    <s-flex :wrap="false" align="center">
                      <s-tag v-if="row.hidden" size="small">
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
                        <s-text v-if="row.note" class="row-note" type="info">{{ row.note }}</s-text>
                      </s-flex>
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
  </app-page>
</template>

<style lang="sass" scoped>
.page-bar
  display: flex
  flex-wrap: wrap
  align-items: center
  gap: 8px

.counters
  margin-right: auto

  .mx-figure
    margin-right: 6px
    font-size: 1.3em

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

.row-note
  font-size: .8em
</style>
