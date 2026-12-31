<script setup>
import { NPopover } from "naive-ui";

defineOptions({ inheritAttrs: false });

const props = defineProps({
  showArrow: {
    type: Boolean,
    default: false,
  },
});
</script>

<template>
  <n-popover :show-arrow="props.showArrow" v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-popover>
</template>
