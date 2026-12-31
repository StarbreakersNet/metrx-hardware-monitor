<script setup>
import { NTabPane } from "naive-ui";

// NTabs reconnaît ses panneaux à cette marque et lit leur prop name
defineOptions({ __TAB_PANE__: true, inheritAttrs: false });

const props = defineProps({
  name: {
    type: [String, Number],
    required: true,
  },
});
</script>

<template>
  <n-tab-pane :name="props.name" v-bind="$attrs">
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </n-tab-pane>
</template>
