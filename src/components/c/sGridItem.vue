<script setup>
import { NGridItem } from "naive-ui";

// NGrid ne place que les enfants qui portent cette marque
defineOptions({ __GRID_ITEM__: true, inheritAttrs: false });
</script>

<template>
  <n-grid-item v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-grid-item>
</template>
