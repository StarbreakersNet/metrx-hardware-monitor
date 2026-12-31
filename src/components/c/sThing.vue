<script setup>
import { NThing } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-thing class="s-thing" v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-thing>
</template>

<style lang="sass" scoped>
.s-thing :deep(.n-thing-main__description)
  font-size: 13px
  font-weight: 400
  color: var(--mx-muted)
</style>
