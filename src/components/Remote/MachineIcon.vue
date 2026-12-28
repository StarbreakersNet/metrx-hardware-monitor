<script setup>
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useMachineColors } from "@/composables/useMachineColors";

/** Icône d'un autre Metrx, à sa couleur : la même partout où il apparaît */
const props = defineProps({
  // { id, name }
  machine: {
    type: Object,
    required: true,
  },
  online: {
    type: Boolean,
    required: true,
  },
});

const { getColor } = useMachineColors();
</script>

<template>
  <app-icon
    :name="props.online ? 'access-point' : 'access-point-off'"
    :style="{ color: getColor(props.machine), flexShrink: 0 }" />
</template>
