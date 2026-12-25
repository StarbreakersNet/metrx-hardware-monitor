<script setup>
import { formatValue, getCommonScale, getValueUnit } from "@/appUtils";
import AppSkeletonInput from "@/components/AppSkeletonInput.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { UNITS } from "@/models/units";
import { useUserStore } from "@/stores/user";
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

const props = defineProps({
  // Une entrée par série : { description, name, value, color, colorType }
  lastValueCollection: {
    type: Array,
    required: true,
  },
  icon: {
    type: String,
    default: undefined,
  },
  unit: {
    type: String,
    default: undefined,
  },
  editMode: {
    type: Boolean,
    default: false,
  },
  animationDuration: {
    type: Number,
    default: 1000,
  },
  precision: {
    type: Number,
    default: 1,
  },
});

const { settings } = useUserStore();
const { t } = useI18n();

const previousValues = ref({});

watch(
  () => props.lastValueCollection,
  (values, oldValues) => {
    oldValues.forEach(({ description, value }) => {
      previousValues.value[description] = value;
    });
  }
);

// Même multiple que la valeur d'arrivée : de 680 MHz à 1,4 GHz, l'animation part de 0,68
function getAnimationStart(serie) {
  const { divisor } = getCommonScale(serie.value, props.unit);

  return (previousValues.value[serie.description] ?? 0) / divisor;
}

function getAnimationEnd(serie) {
  return Number(formatValue({ value: serie.value, unit: props.unit }));
}

const isMerged = computed(() => props.lastValueCollection.length > 1);

function hasValue(serie) {
  return serie.value !== null && serie.value !== undefined;
}

// Les mégahertz se lisent sans décimales, les gigahertz non
function getPrecision(value) {
  return props.unit === UNITS.HERTZ && value < 1e9 ? 0 : props.precision;
}

function onSerieColorChange(serie, color) {
  settings.chartsColors[serie.description] = color;
}

function onSerieColorRemove(serie) {
  delete settings.chartsColors[serie.description];
}
</script>

<template>
  <div :class="{ 'is-merged': isMerged }" class="last-values">
    <div
      v-for="lastValue in lastValueCollection"
      :key="'value#' + lastValue.description"
      :class="`is-${lastValue.colorType}`"
      class="last-value">
      <n-color-picker
        :actions="['clear']"
        :modes="['hsl', 'hex']"
        :value="lastValue.color"
        @clear="onSerieColorRemove(lastValue)"
        @update:value="onSerieColorChange(lastValue, $event)">
        <template #trigger="{ onClick, ref: setTriggerRef }">
          <button
            :ref="setTriggerRef"
            :aria-label="t('charts.serieColor', { name: lastValue.name })"
            :style="{ color: lastValue.color }"
            class="serie-swatch"
            type="button"
            @click="onClick">
            <app-icon v-if="!settings.showChartTitle" :name="props.icon" />
            <i v-else />
          </button>
        </template>
      </n-color-picker>
      <span v-if="isMerged || !settings.showChartTitle" class="serie-name">
        {{ lastValue.name }}
      </span>
      <app-skeleton-input :show="props.editMode" round>
        <span v-if="!hasValue(lastValue)" class="mx-figure number">—</span>
        <span v-else class="mx-figure number">
          <app-icon
            v-if="['warning', 'error'].includes(lastValue.colorType)"
            :aria-label="t(`charts.level.${lastValue.colorType}`)"
            class="level-icon"
            name="alert-triangle-filled"
            role="img"
            size=".62em" />
          <n-number-animation
            :duration="props.animationDuration"
            :from="getAnimationStart(lastValue)"
            :precision="getPrecision(lastValue.value)"
            :to="getAnimationEnd(lastValue)" />
          <small>{{ getValueUnit(lastValue.value, props.unit) }}</small>
        </span>
      </app-skeleton-input>
    </div>
  </div>
</template>

<style lang="sass" scoped>
.last-values
  display: flex
  flex-wrap: wrap
  justify-content: flex-end
  gap: 0 16px

.last-value
  display: flex
  align-items: center
  gap: 6px

.serie-swatch
  display: grid
  place-items: center
  min-width: 24px
  height: 28px
  padding: 0
  border: 0
  background: none
  cursor: pointer

  i
    width: 10px
    height: 10px
    border-radius: 3px
    background: currentColor
    transition: transform .2s ease

  &:hover i
    transform: scale(1.3)

.serie-name
  font-size: 13px
  color: var(--mx-muted)

.number
  display: inline-flex
  align-items: baseline
  gap: 5px
  font-size: 30px
  line-height: 1.1
  white-space: nowrap
  color: var(--mx-text)
  transition: color .3s

  small
    font-size: .52em
    font-weight: 600

.level-icon
  align-self: center

.is-warning .number
  color: var(--mx-warning)

.is-error .number
  color: var(--mx-danger)

.is-merged
  gap: 0 12px

  .serie-swatch
    min-width: 16px

  .number
    font-size: 23px

    small
      font-size: 13px

@container tile (max-width: 385px)
  .is-merged .number
    font-size: 20px
</style>
