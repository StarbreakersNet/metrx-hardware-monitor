<script setup>
import { NFloatButton } from "naive-ui";

defineOptions({ inheritAttrs: false });

const props = defineProps({
  shape: {
    type: String,
    default: "square",
  },
});
</script>

<template>
  <n-float-button :shape="props.shape" v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-float-button>
</template>
