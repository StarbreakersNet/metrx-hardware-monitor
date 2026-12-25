<script setup>
import { NSpin } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-spin v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-spin>
</template>
