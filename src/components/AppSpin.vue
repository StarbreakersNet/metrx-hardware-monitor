<script setup>
import SSpin from "@/components/c/sSpin.vue";
import LoaderSpinner from "@/components/LoaderSpinner.vue";

defineProps({
  contentClasser: {
    type: String,
    default: undefined,
  },
  contentStyle: {
    type: [String, Object],
    default: undefined,
  },
  description: {
    type: String,
    default: undefined,
  },
  rotate: {
    type: Boolean,
    default: false,
  },
  size: {
    type: [String, Number],
    default: "medium",
  },
  show: {
    type: Boolean,
    default: true,
  },
  strokeWidth: {
    type: Number,
    default: undefined,
  },
  stroke: {
    type: String,
    default: undefined,
  },
  delay: {
    type: Number,
    default: undefined,
  },
});
</script>

<template>
  <s-spin
    :content-classer="contentClasser"
    :content-style="contentStyle"
    :delay="delay"
    :description="description"
    :rotate="rotate"
    :show="show"
    :size="size"
    :stroke="stroke"
    :stroke-width="strokeWidth">
    <template #default>
      <slot name="default" />
    </template>
    <template #description>
      <slot name="description" />
    </template>
    <template #icon>
      <slot name="icon">
        <loader-spinner />
      </slot>
    </template>
  </s-spin>
</template>

<style lang="sass" scoped></style>
