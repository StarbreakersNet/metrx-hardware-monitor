<script setup>
import { isWindowVisible } from "@/composables/windowVisibility";
import { NNumberAnimation } from "naive-ui";

defineOptions({ inheritAttrs: false });

const props = defineProps({
  from: {
    type: Number,
    default: 0,
  },
  to: {
    type: Number,
    default: 0,
  },
});
</script>

<template>
  <n-number-animation
    v-bind="$attrs"
    :from="isWindowVisible ? props.from : props.to"
    :to="props.to" />
</template>
