<script setup>
import { NSelect } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-select v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-select>
</template>
