<script setup>
import { NGrid } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-grid v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-grid>
</template>
