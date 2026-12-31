<script setup>
import { NSwitch } from "naive-ui";

defineOptions({ inheritAttrs: false });

const props = defineProps({
  round: {
    type: Boolean,
    default: false,
  },
});
</script>

<template>
  <n-switch :round="props.round" v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-switch>
</template>
