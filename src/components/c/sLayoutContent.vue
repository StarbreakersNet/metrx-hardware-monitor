<script setup>
import { NLayoutContent } from "naive-ui";

defineOptions({ inheritAttrs: false });

const props = defineProps({
  nativeScrollbar: {
    type: Boolean,
    default: false,
  },
});
</script>

<template>
  <n-layout-content :native-scrollbar="props.nativeScrollbar" v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-layout-content>
</template>
