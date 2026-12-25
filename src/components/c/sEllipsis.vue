<script setup>
import { NEllipsis } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-ellipsis v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-ellipsis>
</template>
