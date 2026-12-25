<script setup>
import { NMenu } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-menu v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-menu>
</template>
