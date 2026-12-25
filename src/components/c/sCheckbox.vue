<script setup>
import { NCheckbox } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-checkbox v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-checkbox>
</template>
