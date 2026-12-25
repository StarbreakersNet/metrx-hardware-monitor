<script setup>
import { NTag } from "naive-ui";

defineOptions({ inheritAttrs: false });

const props = defineProps({
  bordered: {
    type: Boolean,
    default: false,
  },
});
</script>

<template>
  <n-tag :bordered="props.bordered" v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-tag>
</template>
