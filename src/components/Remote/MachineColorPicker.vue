<script setup>
import SButton from "@/components/c/sButton.vue";
import SColorPicker from "@/components/c/sColorPicker.vue";
import MachineIcon from "@/components/Remote/MachineIcon.vue";
import { useMachineColors } from "@/composables/useMachineColors";
import { useI18n } from "vue-i18n";

const props = defineProps({
  // { id, name, status }
  machine: {
    type: Object,
    required: true,
  },
});

const { t } = useI18n();
const { getPalette, getColor, setColor, hasCustomColor, resetColor } = useMachineColors();
</script>

<template>
  <s-color-picker
    :modes="['hex']"
    :show-alpha="false"
    :swatches="getPalette()"
    :value="getColor(props.machine)"
    @update:value="setColor(props.machine, $event)">
    <template #trigger="{ onClick, ref: setTriggerRef }">
      <s-button :ref="setTriggerRef" size="small" @click="onClick">
        <template #icon>
          <machine-icon :machine="props.machine" :online="props.machine.status === 'online'" />
        </template>
        {{ t("remote.color") }}
      </s-button>
    </template>
    <template #action>
      <s-button
        :disabled="!hasCustomColor(props.machine)"
        size="small"
        @click="resetColor(props.machine)">
        {{ t("remote.defaultColor") }}
      </s-button>
    </template>
  </s-color-picker>
</template>
