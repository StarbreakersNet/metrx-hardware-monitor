<script setup>
import { NColorPicker } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-color-picker v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-color-picker>
</template>
