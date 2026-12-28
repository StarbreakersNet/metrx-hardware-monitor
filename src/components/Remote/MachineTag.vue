<script setup>
import SEllipsis from "@/components/c/sEllipsis.vue";
import STag from "@/components/c/sTag.vue";
import STooltip from "@/components/c/sTooltip.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useI18n } from "vue-i18n";

/** Machine d'où vient une mesure lue sur le réseau : { name, online } */
const props = defineProps({
  machine: {
    type: Object,
    required: true,
  },
});

const { t } = useI18n();
</script>

<template>
  <s-tooltip>
    <template #trigger>
      <s-tag :type="props.machine.online ? 'primary' : 'default'" class="machine-tag" size="small">
        <template #icon>
          <app-icon :name="props.machine.online ? 'access-point' : 'access-point-off'" size="14" />
        </template>
        <s-ellipsis :tooltip="false">{{ props.machine.name }}</s-ellipsis>
      </s-tag>
    </template>
    {{
      t(`remote.tag.${props.machine.online ? "online" : "offline"}`, { name: props.machine.name })
    }}
  </s-tooltip>
</template>

<style lang="sass" scoped>
.machine-tag
  flex-shrink: 1
  min-width: 44px
  max-width: 12em

  :deep(.n-tag__content)
    min-width: 0
</style>
