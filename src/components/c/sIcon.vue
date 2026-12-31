<script setup>
import { NIcon } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-icon v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-icon>
</template>
