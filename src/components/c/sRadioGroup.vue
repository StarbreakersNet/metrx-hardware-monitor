<script setup>
import { NRadioGroup } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-radio-group v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-radio-group>
</template>
