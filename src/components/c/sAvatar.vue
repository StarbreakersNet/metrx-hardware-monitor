<script setup>
import { NAvatar } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-avatar class="s-avatar" v-bind="$attrs">
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps ?? {}" />
    </template>
  </n-avatar>
</template>

<style lang="sass" scoped>
.s-avatar.n-avatar
  color: var(--mx-brand)
</style>
