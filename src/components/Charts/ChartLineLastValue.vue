<script setup>
import { formatValue, getCommonScale, getValueUnit, withOpacity } from "@/appUtils";
import AppSkeletonInput from "@/components/AppSkeletonInput.vue";
import SColorPicker from "@/components/c/sColorPicker.vue";
import SNumberAnimation from "@/components/c/sNumberAnimation.vue";
import STag from "@/components/c/sTag.vue";
import STooltip from "@/components/c/sTooltip.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { UNITS } from "@/models/units";
import { useUserStore } from "@/stores/user";
import { computed, ref, watch } from "vue";
import { useI18n } from "vue-i18n";

const props = defineProps({
  // Une entrée par série : { id, name, icon, colorKey, machine, value, color, colorType }
  lastValueCollection: {
    type: Array,
    required: true,
  },
  unit: {
    type: String,
    default: undefined,
  },
  // Sans leur valeur, les séries d'un graphique fusionné gardent leur icône : c'est sa légende
  showValue: {
    type: Boolean,
    default: true,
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
    oldValues.forEach(({ id, value }) => {
      previousValues.value[id] = value;
    });
  }
);

// Même multiple que la valeur d'arrivée : de 680 MHz à 1,4 GHz, l'animation part de 0,68
function getAnimationStart(serie) {
  const { divisor } = getCommonScale(serie.value, props.unit);

  return (previousValues.value[serie.id] ?? 0) / divisor;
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

function hasAlert(serie) {
  return ["warning", "error"].includes(serie.colorType);
}

// Un tag par série, à sa couleur, sauf si la valeur dépasse un seuil
function getTagProps(serie) {
  return hasAlert(serie)
    ? { type: serie.colorType }
    : { color: { color: withOpacity(serie.color, 0.14) } };
}

function onSerieColorChange(serie, color) {
  settings.chartsColors[serie.colorKey] = color;
}

function onSerieColorRemove(serie) {
  delete settings.chartsColors[serie.colorKey];
}
</script>

<template>
  <div
    :class="{
      'is-merged': isMerged,
      'icons-only': isMerged && !props.showValue,
      'is-hidden': !isMerged && !props.showValue,
    }"
    class="last-values">
    <s-tooltip v-for="lastValue in lastValueCollection" :key="lastValue.id">
      <template #trigger>
        <component
          :is="isMerged ? STag : 'div'"
          :class="`is-${lastValue.colorType}`"
          v-bind="isMerged ? getTagProps(lastValue) : null"
          class="last-value">
          <s-color-picker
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
                class="serie-icon"
                type="button"
                @click="onClick">
                <app-icon :name="lastValue.icon" size="18" />
              </button>
            </template>
          </s-color-picker>
          <app-icon
            v-if="isMerged && lastValue.machine"
            :name="lastValue.machine.online ? 'access-point' : 'access-point-off'"
            class="remote-mark"
            size="14" />
          <app-skeleton-input :show="props.editMode">
            <span v-if="!hasValue(lastValue)" class="mx-figure number">—</span>
            <span v-else class="mx-figure number">
              <s-number-animation
                :duration="props.animationDuration"
                :from="getAnimationStart(lastValue)"
                :precision="getPrecision(lastValue.value)"
                :to="getAnimationEnd(lastValue)" />
              <small>{{ getValueUnit(lastValue.value, props.unit) }}</small>
            </span>
          </app-skeleton-input>
        </component>
      </template>
      {{ lastValue.name }}
      <template v-if="hasAlert(lastValue)">
        · {{ t(`charts.level.${lastValue.colorType}`) }}
      </template>
    </s-tooltip>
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

.serie-icon
  display: grid
  place-items: center
  height: 28px
  padding: 0
  border: 0
  background: none
  cursor: pointer

  svg
    transition: transform .2s ease

  &:hover svg
    transform: scale(1.15)

.remote-mark
  flex-shrink: 0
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

.is-warning .number
  color: var(--mx-warning)

.is-error .number
  color: var(--mx-danger)

.is-merged
  justify-content: flex-start
  gap: 5px

  .last-value
    height: 30px
    padding: 0 8px 0 7px

    :deep(.n-tag__content)
      display: flex
      align-items: center
      gap: 5px

  .number
    font-size: 20px

    small
      font-size: 12px

.is-hidden,
.icons-only .app-skeleton
  display: none

// Tuiles basses du mode dashboard (voir ChartLine.vue)
@container tile (max-height: 120px)
  .number
    font-size: 24px

@container tile (max-height: 63px)
  .is-hidden
    display: flex

  .icons-only .app-skeleton
    display: block

  .number,
  .is-merged .number
    font-size: 18px

@container tile (max-height: 63px) and (max-width: 240px)
  .is-merged
    flex-wrap: nowrap
    gap: 3px

    .last-value
      height: 26px
      padding: 0 4px

      :deep(.n-tag__content)
        gap: 3px

    .number
      gap: 2px
      font-size: 14px

      small
        font-size: 10px

    .remote-mark
      display: none
</style>
