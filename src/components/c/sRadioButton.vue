<script setup>
import { NRadioButton } from "naive-ui";

// NRadioGroup reconnaît ses boutons à ce nom
defineOptions({ name: "RadioButton", inheritAttrs: false });
</script>

<template>
  <n-radio-button v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-radio-button>
</template>
