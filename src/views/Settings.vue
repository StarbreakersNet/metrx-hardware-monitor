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
import AppScrollLayout from "@/components/Layouts/AppScrollLayout.vue";
import SharingSettings from "@/components/Remote/SharingSettings.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useMinWidth } from "@/composables/useMinWidth";
import { getChartEntries, getVisibleEntries } from "@/models/chartEntries";
import settingsAvailable from "@/models/settingsAvailable";
import { useSystemStore } from "@/stores/system";
import { useUserStore } from "@/stores/user";
import { computed, onDeactivated, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

const user = useUserStore();
const system = useSystemStore();
const { t } = useI18n();

const categories = settingsAvailable.filter(setting => setting.type === "categ");
const tab = ref(categories[0]?.key);

// Onglets sur le côté quand la page est assez large, au-dessus des réglages sinon
const SIDE_TABS_MIN_WIDTH = 700;
const tabsBox = ref(null);
const isWide = useMinWidth(tabsBox, SIDE_TABS_MIN_WIDTH);

// Naive UI n'anime le contenu des onglets que s'ils sont au-dessus ou en dessous
const slideDirection = ref(null);
const tabNames = [...categories.map(({ key }) => key), "network", "danger"];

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
  <app-page filled>
    <div ref="tabsBox" class="settings-box">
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
          <div v-if="category.preview && preview" class="live-preview">
            <s-text class="preview-label" depth="3">{{ t("settings.preview") }}</s-text>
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
          </div>
          <app-scroll-layout class="settings-scroll">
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
                    :disabled="setting.disabled?.(user)"
                    :max="setting.max"
                    :min="setting.min"
                    :options="translateOptions(setting.options)"
                    :path="setting.storePath"
                    :store="user"
                    :type="setting.type" />
                </template>
              </s-list-item>
            </s-list>
          </app-scroll-layout>
        </s-tab-pane>
        <s-tab-pane name="network">
          <template #tab>
            <s-flex :wrap="false" align="center">
              <app-icon name="access-point" />
              {{ t("settings.categories.network") }}
            </s-flex>
          </template>
          <app-scroll-layout class="settings-scroll">
            <sharing-settings />
          </app-scroll-layout>
        </s-tab-pane>
        <s-tab-pane name="danger">
          <template #tab>
            <s-flex :wrap="false" align="center">
              <app-icon name="rotate-2" />
              {{ t("settings.categories.danger") }}
            </s-flex>
          </template>
          <app-scroll-layout class="settings-scroll">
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
          </app-scroll-layout>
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

// Seules les options défilent : les onglets et l'aperçu restent en place.
// La barre de défilement se place dans la marge de la page, à droite des options.
.settings-box
  --scrollbar-room: 1em

  flex: 1
  min-height: 0
  margin-right: calc(var(--scrollbar-room) * -1)

.settings-tabs
  height: 100%

  :deep(.n-tabs-pane-wrapper)
    flex: 1
    min-height: 0

  :deep(.n-tab-pane)
    display: flex
    flex-direction: column
    box-sizing: border-box
    height: 100%
    padding-block: 0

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

.live-preview
  display: flex
  flex-direction: column
  gap: 8px
  padding: 1em var(--scrollbar-room) 0 0

  // L'aperçu ne dépasse pas 40 % de la fenêtre
  :deep(.chart-wrapper)
    max-height: calc(40cqh - 110px)

.settings-scroll
  flex: 1
  min-height: 0

  :deep(.scroll-layout-content)
    padding-right: var(--scrollbar-room)

@container window (max-height: 720px)
  .preview-label
    display: none

  .live-preview :deep(.chart-wrapper)
    max-height: calc(40cqh - 120px)

// Très basse : l'aperçu garde sa courbe et sa valeur, sans minimum, moyenne ni maximum
@container window (max-height: 560px)
  .live-preview :deep(.n-card__footer)
    display: none

  .live-preview :deep(.n-card-content)
    padding-bottom: 10px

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
