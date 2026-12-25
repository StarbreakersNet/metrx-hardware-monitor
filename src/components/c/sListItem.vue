<script setup>
import { NListItem } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-list-item v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-list-item>
</template>
