<script setup>
import STag from "@/components/c/sTag.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useMachineColorsStore } from "@/stores/machineColors";
import { computed } from "vue";

/** Pastille d'un autre Metrx, à sa couleur : la même partout où il apparaît */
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

// Hors ligne, un contour remplace le fond : l'état se voit aussi sans distinguer les teintes
const tagColor = computed(() => {
  const { main, soft } = colors.getColor(props.machineId);

  return { textColor: main, borderColor: main, color: props.online ? soft : "transparent" };
});
</script>

<template>
  <s-tag
    :bordered="!props.online"
    :color="tagColor"
    :theme-overrides="{ padding: '0 3px' }"
    size="small">
    <app-icon :name="props.online ? 'access-point' : 'access-point-off'" size="16" />
  </s-tag>
</template>
