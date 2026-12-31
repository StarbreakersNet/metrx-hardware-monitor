<script setup>
import { NPopconfirm } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-popconfirm v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-popconfirm>
</template>
