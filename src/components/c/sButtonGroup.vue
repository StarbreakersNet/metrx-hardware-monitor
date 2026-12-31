<script setup>
import { NButtonGroup } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-button-group v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-button-group>
</template>
