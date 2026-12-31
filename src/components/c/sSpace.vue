<script setup>
import { NSpace } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-space v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-space>
</template>
