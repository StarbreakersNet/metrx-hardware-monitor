<script setup>
import { NInputNumber } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-input-number v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-input-number>
</template>
