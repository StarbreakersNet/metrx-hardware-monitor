<script setup>
import { NText } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-text v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-text>
</template>
