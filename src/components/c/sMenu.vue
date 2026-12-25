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

<style lang="sass">
// Le tooltip du menu replié est créé par NMenu, sans passer par s-tooltip
.n-menu-tooltip > .n-popover-arrow-wrapper
  display: none
</style>
