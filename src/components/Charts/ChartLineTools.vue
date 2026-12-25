<script setup>
import HPopover from "@/components/c/hPopover.vue";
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
  <h-popover style="padding: 0" trigger="click">
    <template #trigger>
      <n-button :aria-label="t('charts.tools.title')" size="small" text>
        <template #icon>
          <app-icon name="dots" />
        </template>
      </n-button>
    </template>
    <template #default>
      <n-card :bordered="false" size="small">
        <template #header>
          <n-flex align="center">
            <app-icon name="tools" />
            <n-text>{{ t("charts.tools.title") }}</n-text>
          </n-flex>
        </template>
        <template #header-extra>
          <h-popover placement="right" trigger="hover">
            <template #trigger>
              <n-button :disabled="!canResetThresholds" size="small" text @click="resetThresholds">
                <template #icon>
                  <app-icon name="rotate-2" />
                </template>
              </n-button>
            </template>
            <template #default>{{ t("common.reset") }}</template>
          </h-popover>
        </template>
        <template #default>
          <n-flex vertical>
            <template v-for="setting in chartLineToolsAvailable" :key="setting.storeKey">
              <template v-if="setting.type === 'checkbox'">
                <n-checkbox
                  :checked="chartConfigValues[setting.storeKey]"
                  :label="t(setting.labelKey)"
                  @update:checked="udpateChartSettings(setting.storeKey, $event)" />
              </template>
            </template>
            <n-checkbox
              :checked="showThresholds"
              @update:checked="setThresholds({ newShowThresholds: $event })">
              {{ t("charts.tools.showThresholds") }}
            </n-checkbox>
            <n-flex align="flex-end" vertical>
              <n-flex>
                <span>{{ t("charts.tools.warningThreshold") }}</span>
                <n-input-number
                  :disabled="!showThresholds"
                  :loading="!thresholdWarning"
                  :max="thresholdDanger"
                  :min="0"
                  :value="thresholdWarning"
                  size="small"
                  @update:value="setThresholds({ newWarningThreshold: $event })">
                  <template #suffix>%</template>
                </n-input-number>
              </n-flex>
              <n-flex>
                <span>{{ t("charts.tools.dangerThreshold") }}</span>
                <n-input-number
                  :disabled="!showThresholds"
                  :loading="!thresholdDanger"
                  :max="100"
                  :min="thresholdWarning"
                  :value="thresholdDanger"
                  size="small"
                  @update:value="setThresholds({ newDangerThreshold: $event })">
                  <template #suffix>%</template>
                </n-input-number>
              </n-flex>
            </n-flex>
          </n-flex>
        </template>
      </n-card>
    </template>
  </h-popover>
</template>

<style lang="sass" scoped>
.n-input-number
  max-width: 10em
</style>
