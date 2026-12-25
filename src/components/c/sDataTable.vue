<script setup>
import { NDataTable } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-data-table v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-data-table>
</template>
