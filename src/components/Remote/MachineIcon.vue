<script setup>
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useMachineColorsStore } from "@/stores/machineColors";

/** Icône d'un autre Metrx, à sa couleur : la même partout où il apparaît */
const props = defineProps({
  machineId: {
    type: String,
    required: true,
  },
  online: {
    type: Boolean,
    required: true,
  },
});

const colors = useMachineColorsStore();
</script>

<template>
  <app-icon
    :name="props.online ? 'access-point' : 'access-point-off'"
    :style="{ color: colors.getColor(props.machineId), flexShrink: 0 }" />
</template>
