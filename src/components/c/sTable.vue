<script setup>
import { NTable } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-table v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-table>
</template>
