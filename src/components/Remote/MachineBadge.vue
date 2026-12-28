<script setup>
import STag from "@/components/c/sTag.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useMachineColorsStore } from "@/stores/machineColors";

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
</script>

<template>
  <s-tag
    :class="{ 'is-offline': !props.online }"
    :style="{ '--machine-color': colors.getColor(props.machineId) }"
    class="machine-badge"
    size="small">
    <app-icon :name="props.online ? 'access-point' : 'access-point-off'" size="14" />
  </s-tag>
</template>

<style lang="sass" scoped>
.machine-badge
  flex-shrink: 0
  height: 20px
  padding: 0 3px
  color: var(--mx-card)
  background: var(--machine-color)

  :deep(.n-tag__content)
    display: flex

  // Vidée de sa couleur : l'état se voit aussi sans distinguer les teintes
  &.is-offline
    color: var(--machine-color)
    background: none
    box-shadow: inset 0 0 0 1px var(--machine-color)
</style>
