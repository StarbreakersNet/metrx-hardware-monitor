<script setup>
import ChartLine from "@/components/Charts/ChartLine.vue";
import InputSettings from "@/components/InputSettings.vue";
import AppPage from "@/components/Layouts/AppPage.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { getChartEntries, getVisibleEntries } from "@/models/chartEntries";
import settingsAvailable from "@/models/settingsAvailable";
import { useSystemStore } from "@/stores/system";
import { useUserStore } from "@/stores/user";
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";

const user = useUserStore();
const system = useSystemStore();
const { t } = useI18n();

const categories = settingsAvailable.filter(setting => setting.type === "categ");
const tab = ref(categories[0]?.key);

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
    <n-tabs v-model:value="tab" animated class="settings-tabs" type="line">
      <n-tab-pane v-for="mainSetting in categories" :key="mainSetting.key" :name="mainSetting.key">
        <template #tab>
          <n-flex :size="10" :wrap="false" align="center">
            <app-icon :name="mainSetting.icon" />
            {{ t(`settings.categories.${mainSetting.key}`) }}
          </n-flex>
        </template>
        <n-flex size="large" vertical>
          <n-flex v-if="mainSetting.key === 'charts' && preview" size="small" vertical>
            <n-text depth="3">{{ t("settings.preview") }}</n-text>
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
          </n-flex>
          <n-card content-style="padding: 0 20px">
            <div v-for="setting in mainSetting.children" :key="setting.key" class="setting">
              <app-icon :name="setting.icon" class="setting-icon" size="1.5em" />
              <div class="setting-text">
                <n-text strong>{{ t(`settings.items.${setting.key}.label`) }}</n-text>
                <n-text class="setting-description" depth="3" tag="p">
                  {{ t(`settings.items.${setting.key}.description`) }}
                </n-text>
                <n-alert v-if="setting.info" class="setting-info" type="info">
                  <template #icon>
                    <app-icon name="info-square-rounded" />
                  </template>
                  <template #default>
                    {{ t(`settings.items.${setting.key}.info`) }}
                  </template>
                </n-alert>
              </div>
              <input-settings
                :max="setting.max"
                :min="setting.min"
                :options="translateOptions(setting.options)"
                :path="setting.storePath"
                :store="user"
                :type="setting.type"
                class="setting-input" />
            </div>
          </n-card>
        </n-flex>
      </n-tab-pane>
      <n-tab-pane name="danger">
        <template #tab>
          <n-flex :size="10" :wrap="false" align="center">
            <app-icon name="alert-triangle" />
            {{ t("settings.categories.danger") }}
          </n-flex>
        </template>
        <n-flex align="start" size="large" vertical>
          <n-alert :show-icon="false" type="info">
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
          </n-alert>
          <n-popconfirm
            :negative-button-props="{ secondary: true }"
            :positive-button-props="{ type: 'error' }"
            @positive-click="user.resetAllSettings()">
            <template #trigger>
              <n-button secondary type="error">{{ t("settings.reset.button") }}</n-button>
            </template>
            <template #default>
              <n-text>{{ t("settings.reset.confirm") }}</n-text>
            </template>
          </n-popconfirm>
        </n-flex>
      </n-tab-pane>
    </n-tabs>
  </app-page>
</template>
<style lang="sass" scoped>
// Onglets sur le côté quand la fenêtre est assez large, au-dessus des réglages sinon
.settings-tabs
  display: grid
  grid-template-columns: 200px minmax(0, 780px)
  gap: 28px

  :deep(.n-tabs-pane-wrapper)
    min-width: 0

  :deep(.n-tab-pane)
    padding: 0

  :deep(.n-tabs-tab)
    padding: 9px 12px
    border-radius: 8px
    transition: background .2s

    &:hover
      background: var(--mx-brand-soft)

  :deep(.n-tabs-tab--active)
    color: var(--mx-text) !important
    background: var(--mx-brand-soft)

  :deep(.n-tabs-tab-pad),
  :deep(.n-tabs-bar)
    display: none

  :deep(.n-tabs-nav-scroll-content)
    border: 0 !important

@container window (min-width: 761px)
  .settings-tabs
    :deep(.n-tabs-wrapper),
    :deep(.n-tabs-nav-scroll-content),
    :deep(.n-tabs-nav)
      flex-direction: column
      align-items: stretch
      width: 100%

    :deep(.n-tabs-tab-wrapper),
    :deep(.n-tabs-tab)
      width: 100%
      box-sizing: border-box

@container window (max-width: 760px)
  .settings-tabs
    grid-template-columns: minmax(0, 1fr)
    gap: 14px

.setting
  display: flex
  align-items: center
  gap: 16px
  padding: 15px 0

  & + .setting
    border-top: 1px solid var(--mx-line)

.setting-icon
  flex-shrink: 0
  align-self: flex-start
  color: var(--mx-muted)

.setting-text
  flex: 1
  min-width: 0

.setting-description
  margin: 1px 0 0
  font-size: 13px
  text-wrap: pretty

.setting-info
  max-width: 62ch
  margin-top: 6px

.setting-input
  flex-shrink: 0

@container window (max-width: 560px)
  .setting
    flex-wrap: wrap
    gap: 10px 14px

  .setting-text
    flex-basis: calc(100% - 40px)

  .setting-input
    margin-left: 35px
</style>
