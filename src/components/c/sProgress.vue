<script setup>
import { NProgress } from "naive-ui";

defineOptions({ inheritAttrs: false });

const props = defineProps({
  height: {
    type: Number,
    default: 6,
  },
  showIndicator: {
    type: Boolean,
    default: false,
  },
});
</script>

<template>
  <n-progress
    :border-radius="0"
    :fill-border-radius="0"
    :height="props.height"
    :show-indicator="props.showIndicator"
    class="s-progress"
    v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-progress>
</template>

<style lang="sass" scoped>
// Une jauge en broches, comme celles des graphiques
.s-progress :deep(.n-progress-graph-line-rail)
  mask: repeating-linear-gradient(90deg, #000 0 6px, transparent 6px 9px)
</style>
