<script setup>
import AppIcon from "@/components/Utils/AppIcon.vue";
import chartLineToolsAvailable from "@/models/chartLineToolsAvailable";
import { useUserStore } from "@/stores/user";
import { computed, watch } from "vue";
import { useI18n } from "vue-i18n";

const thresholdsData = defineModel("thresholdsData", {
  type: Object,
  required: true,
});

const props = defineProps({
  chartId: {
    type: String,
    required: true,
  },
  // Borne haute du graphique ; absente quand l'échelle est automatique (pas de seuils alors)
  max: {
    type: Number,
    default: undefined,
  },
});

const { settings } = useUserStore();
const { t } = useI18n();

const chartConfig = computed(() => {
  return settings.chartsSettings.find(chart => chart.id === props.chartId);
});
const chartConfigValues = computed(() => {
  return chartConfig.value ?? settings.chartsDefault;
});

const showThresholds = computed(() => {
  let value = chartConfig.value?.showThresholds;
  let defaultValue = settings.chartsDefault.showThresholds;
  return value ?? defaultValue;
});
const thresholdWarning = computed(() => {
  let value = chartConfig.value?.warningThreshold;
  let defaultValue = settings.chartsDefault.warningThreshold;
  return value ?? defaultValue;
});
const thresholdDanger = computed(() => {
  let value = chartConfig.value?.dangerThreshold;
  let defaultValue = settings.chartsDefault.dangerThreshold;
  return value ?? defaultValue;
});
const thresholds = computed(() => {
  let warningThreshold = thresholdWarning.value / 100;
  let dangerThreshold = thresholdDanger.value / 100;

  // Sans borne haute, un pourcentage du maximum n'a pas de sens : pas de seuils
  if (!Number.isFinite(props.max)) {
    return {};
  }

  return {
    warning: props.max * warningThreshold,
    danger: props.max * dangerThreshold,
  };
});
const canResetThresholds = computed(() => {
  return chartConfig.value != null;
});

function setThresholds({ newWarningThreshold, newDangerThreshold, newShowThresholds }) {
  let chartDefault = settings.chartsDefault;

  if (chartConfig.value) {
    if (newWarningThreshold != null) {
      chartConfig.value.warningThreshold = newWarningThreshold;
    }

    if (newDangerThreshold != null) {
      chartConfig.value.dangerThreshold = newDangerThreshold;
    }

    if (newShowThresholds != null) {
      chartConfig.value.showThresholds = newShowThresholds;
    }
  } else {
    let query = {
      ...chartDefault,
      id: props.chartId,
    };

    if (newWarningThreshold != null) {
      query.warningThreshold = newWarningThreshold;
    }

    if (newDangerThreshold != null) {
      query.dangerThreshold = newDangerThreshold;
    }

    if (newShowThresholds != null) {
      query.showThresholds = newShowThresholds;
    }

    settings.chartsSettings.push(query);
  }
}

function resetThresholds() {
  settings.chartsSettings = settings.chartsSettings.filter(chart => chart.id !== props.chartId);
  updateThresholdsOptions();
}

function updateThresholdsOptions() {
  if (showThresholds.value) {
    thresholdsData.value = thresholds.value;
  } else {
    thresholdsData.value = {};
  }
}

function udpateChartSettings(key, value) {
  if (chartConfig.value) {
    chartConfig.value[key] = value;
  } else {
    settings.chartsSettings.push({
      ...settings.chartsDefault,
      id: props.chartId,
    });

    chartConfig.value[key] = value;
  }
}

watch(
  [
    () => chartConfig.value?.showThresholds,
    () => chartConfig.value?.warningThreshold,
    () => chartConfig.value?.dangerThreshold,
    () => props.max,
  ],
  () => {
    updateThresholdsOptions();
  },
  { immediate: true }
);

defineExpose({
  thresholds,
});
</script>

<template>
  <n-popover :show-arrow="false" trigger="click">
    <template #trigger>
      <n-button :aria-label="t('charts.tools.title')" size="small" text>
        <template #icon>
          <app-icon name="dots" />
        </template>
      </n-button>
    </template>
    <div class="tools">
      <div class="tools-title">
        <n-flex :size="8" align="center">
          <app-icon name="tools" />
          <n-text strong>{{ t("charts.tools.title") }}</n-text>
        </n-flex>
        <n-popover placement="right" trigger="hover">
          <template #trigger>
            <n-button
              :aria-label="t('common.reset')"
              :disabled="!canResetThresholds"
              size="small"
              text
              @click="resetThresholds">
              <template #icon>
                <app-icon name="rotate-2" />
              </template>
            </n-button>
          </template>
          <template #default>{{ t("common.reset") }}</template>
        </n-popover>
      </div>
      <div v-for="setting in chartLineToolsAvailable" :key="setting.storeKey" class="tools-row">
        {{ t(setting.labelKey) }}
        <n-switch
          :round="false"
          :aria-label="t(setting.labelKey)"
          :value="chartConfigValues[setting.storeKey]"
          size="small"
          @update:value="udpateChartSettings(setting.storeKey, $event)" />
      </div>
      <div class="tools-row">
        {{ t("charts.tools.showThresholds") }}
        <n-switch
          :round="false"
          :aria-label="t('charts.tools.showThresholds')"
          :value="showThresholds"
          size="small"
          @update:value="setThresholds({ newShowThresholds: $event })" />
      </div>
      <div class="thresholds">
        <label>
          <span>
            <i class="warning" />
            {{ t("charts.tools.warningThreshold") }}
          </span>
          <n-input-number
            :disabled="!showThresholds"
            :max="thresholdDanger"
            :min="0"
            :value="thresholdWarning"
            size="small"
            @update:value="setThresholds({ newWarningThreshold: $event })">
            <template #suffix>%</template>
          </n-input-number>
        </label>
        <label>
          <span>
            <i class="danger" />
            {{ t("charts.tools.dangerThreshold") }}
          </span>
          <n-input-number
            :disabled="!showThresholds"
            :max="100"
            :min="thresholdWarning"
            :value="thresholdDanger"
            size="small"
            @update:value="setThresholds({ newDangerThreshold: $event })">
            <template #suffix>%</template>
          </n-input-number>
        </label>
      </div>
    </div>
  </n-popover>
</template>

<style lang="sass" scoped>
.tools
  display: flex
  flex-direction: column
  gap: 2px
  width: 260px
  padding: 4px 2px

.tools-title,
.tools-row
  display: flex
  align-items: center
  justify-content: space-between
  gap: 12px
  min-height: 32px

.thresholds
  display: grid
  grid-template-columns: 1fr 1fr
  gap: 10px
  margin-top: 6px
  padding-top: 10px
  border-top: 1px solid var(--mx-line)

  label
    display: flex
    flex-direction: column
    justify-content: space-between
    gap: 5px
    font-size: 13px

  i
    display: inline-block
    width: 8px
    height: 8px
    margin-right: 6px
    border-radius: 2px
    background: var(--mx-warning)

    &.danger
      background: var(--mx-danger)
</style>
