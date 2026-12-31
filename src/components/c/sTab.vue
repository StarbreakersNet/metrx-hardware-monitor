<script setup>
import { NTab } from "naive-ui";

// NTabs reconnaît ses onglets à cette marque et lit leur prop name
defineOptions({ __TAB__: true, inheritAttrs: false });

const props = defineProps({
  name: {
    type: [String, Number],
    required: true,
  },
});
</script>

<template>
  <n-tab :name="props.name" v-bind="$attrs">
    <template v-for="(_, slotName) in $slots" #[slotName]="slotProps">
      <slot :name="slotName" v-bind="slotProps ?? {}" />
    </template>
  </n-tab>
</template>
