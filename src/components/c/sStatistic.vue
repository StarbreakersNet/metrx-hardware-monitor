<script setup>
import { NStatistic } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-statistic v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-statistic>
</template>
