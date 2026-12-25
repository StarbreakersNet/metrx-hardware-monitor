<script setup>
import SAlert from "@/components/c/sAlert.vue";
import SButton from "@/components/c/sButton.vue";
import SFlex from "@/components/c/sFlex.vue";
import SList from "@/components/c/sList.vue";
import SListItem from "@/components/c/sListItem.vue";
import SPopconfirm from "@/components/c/sPopconfirm.vue";
import STabPane from "@/components/c/sTabPane.vue";
import STabs from "@/components/c/sTabs.vue";
import SText from "@/components/c/sText.vue";
import SThing from "@/components/c/sThing.vue";
import ChartLine from "@/components/Charts/ChartLine.vue";
import InputSettings from "@/components/InputSettings.vue";
import AppPage from "@/components/Layouts/AppPage.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { getChartEntries, getVisibleEntries } from "@/models/chartEntries";
import settingsAvailable from "@/models/settingsAvailable";
import { useSystemStore } from "@/stores/system";
import { useUserStore } from "@/stores/user";
import { computed, onBeforeUnmount, onDeactivated, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

const user = useUserStore();
const system = useSystemStore();
const { t } = useI18n();

const categories = settingsAvailable.filter(setting => setting.type === "categ");
const tab = ref(categories[0]?.key);

// Onglets sur le côté quand la page est assez large, au-dessus des réglages sinon
const SIDE_TABS_MIN_WIDTH = 700;
const tabsBox = ref(null);
const isWide = ref(true);
const resizeObserver = new ResizeObserver(([{ contentRect }]) => {
  // Largeur nulle : la page est en cache, hors de l'écran
  if (contentRect.width) {
    isWide.value = contentRect.width >= SIDE_TABS_MIN_WIDTH;
  }
});

onMounted(() => resizeObserver.observe(tabsBox.value));
onBeforeUnmount(() => resizeObserver.disconnect());

// Naive UI n'anime le contenu des onglets que s'ils sont au-dessus ou en dessous
const slideDirection = ref(null);
const tabNames = [...categories.map(({ key }) => key), "danger"];

watch(tab, (name, previous) => {
  slideDirection.value = tabNames.indexOf(name) > tabNames.indexOf(previous) ? "next" : "prev";
});
onDeactivated(() => {
  slideDirection.value = null;
});

// Une tuile de l'accueil, pour voir l'effet des réglages des graphiques sans changer de page
const preview = computed(() =>
  getVisibleEntries(
    getChartEntries(system.metrics, {
      cpuInfo: system.info.cpu,
      cpuPeakClock: system.cpuPeakClock,
    }),
    user.settings.chartsHidden
  ).find(entry => entry.available)
);

function translateOptions(options) {
  return options?.map(({ labelKey, label, value, icon }) => ({
    label: labelKey ? t(labelKey) : label,
    value,
    icon,
  }));
}
</script>
<template>
  <app-page :title="t('menu.settings')">
    <div ref="tabsBox">
      <s-tabs
        v-model:value="tab"
        :placement="isWide ? 'left' : 'top'"
        :class="slideDirection && `slide-${slideDirection}`"
        animated
        class="settings-tabs"
        type="line">
        <s-tab-pane v-for="category in categories" :key="category.key" :name="category.key">
          <template #tab>
            <s-flex :wrap="false" align="center">
              <app-icon :name="category.icon" />
              {{ t(`settings.categories.${category.key}`) }}
            </s-flex>
          </template>
          <s-flex vertical>
            <template v-if="category.preview && preview">
              <s-text depth="3">{{ t("settings.preview") }}</s-text>
              <chart-line
                :buffer-size="user.settings.chartBufferSize"
                :chart-key="preview.id"
                :data="preview.value"
                :description="preview.description"
                :icon="preview.icon"
                :max="preview.max"
                :min="preview.min"
                :title="t(`charts.titles.${preview.titleKey}`)"
                :unit="preview.unit"
                preview />
            </template>
            <s-list bordered>
              <s-list-item v-for="setting in category.children" :key="setting.key">
                <template #prefix>
                  <app-icon :name="setting.icon" size="1.5em" />
                </template>
                <s-thing
                  :description="t(`settings.items.${setting.key}.description`)"
                  :title="t(`settings.items.${setting.key}.label`)">
                  <s-alert v-if="setting.info" type="info">
                    <template #icon>
                      <app-icon name="info-square-rounded" />
                    </template>
                    {{ t(`settings.items.${setting.key}.info`) }}
                  </s-alert>
                </s-thing>
                <template #suffix>
                  <input-settings
                    :max="setting.max"
                    :min="setting.min"
                    :options="translateOptions(setting.options)"
                    :path="setting.storePath"
                    :store="user"
                    :type="setting.type" />
                </template>
              </s-list-item>
            </s-list>
          </s-flex>
        </s-tab-pane>
        <s-tab-pane name="danger">
          <template #tab>
            <s-flex :wrap="false" align="center">
              <app-icon name="rotate-2" />
              {{ t("settings.categories.danger") }}
            </s-flex>
          </template>
          <s-flex align="start" size="large" vertical>
            <s-alert :show-icon="false" type="info">
              <i18n-t keypath="settings.reset.info" scope="global" tag="span">
                <template #allSettings>
                  <strong>{{ t("settings.reset.allSettings") }}</strong>
                </template>
                <template #defaults>
                  <strong>{{ t("settings.reset.defaults") }}</strong>
                </template>
                <template #charts>
                  <strong>{{ t("settings.reset.charts") }}</strong>
                </template>
              </i18n-t>
            </s-alert>
            <s-popconfirm
              :negative-button-props="{ secondary: true }"
              :positive-button-props="{ type: 'error' }"
              @positive-click="user.resetAllSettings()">
              <template #trigger>
                <s-button secondary type="error">{{ t("settings.reset.button") }}</s-button>
              </template>
              <template #default>
                <s-text>{{ t("settings.reset.confirm") }}</s-text>
              </template>
            </s-popconfirm>
          </s-flex>
        </s-tab-pane>
      </s-tabs>
    </div>
  </app-page>
</template>
<style lang="sass" scoped>
@keyframes slide-pane
  from
    opacity: 0
    transform: translateY(var(--slide-from))

.settings-tabs
  &.slide-next
    --slide-from: 32px

  &.slide-prev
    --slide-from: -32px

  &.n-tabs--left:is(.slide-next, .slide-prev) :deep(.n-tab-pane)
    animation: slide-pane .2s cubic-bezier(.4, 0, .2, 1)

  :deep(.n-list-item__prefix)
    display: flex
    color: var(--mx-muted)

  :deep(.n-list-item__suffix)
    flex-shrink: 0

// Fenêtre étroite : le champ passe sous son libellé
@container window (max-width: 600px)
  .settings-tabs
    :deep(.n-list-item)
      flex-wrap: wrap
      row-gap: 10px

    :deep(.n-list-item__main)
      flex-basis: calc(100% - 60px)

    :deep(.n-list-item__suffix)
      margin-left: calc(1.5em + 20px)
</style>
