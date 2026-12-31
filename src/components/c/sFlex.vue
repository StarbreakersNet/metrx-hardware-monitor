<script setup>
import { NFlex } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-flex v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-flex>
</template>
