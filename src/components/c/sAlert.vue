<script setup>
import { NAlert } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-alert v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-alert>
</template>
