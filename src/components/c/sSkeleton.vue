<script setup>
import { NSkeleton } from "naive-ui";

defineOptions({ inheritAttrs: false });
</script>

<template>
  <n-skeleton v-bind="$attrs" />
</template>
