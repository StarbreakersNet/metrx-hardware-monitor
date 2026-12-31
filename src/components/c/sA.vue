<script setup>
import { NA } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-a v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-a>
</template>
