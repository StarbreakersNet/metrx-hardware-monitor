<script setup>
import { NModal } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-modal v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-modal>
</template>
