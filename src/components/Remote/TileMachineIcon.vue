<script setup>
import STooltip from "@/components/c/sTooltip.vue";
import MachineIcon from "@/components/Remote/MachineIcon.vue";
import { computed } from "vue";
import { useI18n } from "vue-i18n";

/** Machine d'où vient une mesure lue sur le réseau : { id, name, online } */
const props = defineProps({
  machine: {
    type: Object,
    required: true,
  },
});

const { t } = useI18n();

const status = computed(() =>
  t(`remote.tag.${props.machine.online ? "online" : "offline"}`, { name: props.machine.name })
);
</script>

<template>
  <s-tooltip>
    <template #trigger>
      <machine-icon
        :aria-label="status"
        :machine-id="props.machine.id"
        :online="props.machine.online"
        class="tile-machine-icon"
        role="img" />
    </template>
    {{ props.machine.name }}
  </s-tooltip>
</template>
