<script setup>
import { NH1 } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-h1 v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-h1>
</template>
