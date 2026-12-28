<script setup>
import SLayoutContent from "@/components/c/sLayoutContent.vue";
const props = defineProps({
  color: {
    type: String,
    default: "var(--n-color)",
  },
  size: {
    type: String,
    default: "1em",
  },
});
</script>

<template>
  <s-layout-content class="scroll-layout-container">
    <div class="scroll-layout-content">
      <slot name="default" />
    </div>
  </s-layout-content>
</template>

<style lang="sass" scoped>
.scroll-layout-container
  --gradient-color: v-bind(props.color)
  --gradient-size: v-bind(props.size)
  --bottom-bar-room: 80px

  background: var(--gradient-color)
  overflow: auto

  &:before,
  &:after
    z-index: 10
    content: ""
    position: absolute
    width: 100%
    backdrop-filter: blur(.5em)

  &:before
    top: 0
    height: var(--gradient-size)
    background: linear-gradient(to top, transparent 0%, var(--gradient-color) 100%)
    mask: linear-gradient(to top, transparent 0%, var(--gradient-color) 75%)

  &:after
    bottom: 0
    height: calc(var(--gradient-size) * 2)
    background: linear-gradient(to bottom, transparent 0%, var(--gradient-color) 100%)
    mask: linear-gradient(to bottom, transparent 0%, var(--gradient-color) 75%)

  .scroll-layout-content
    padding: var(--gradient-size) 0 calc(var(--gradient-size) * 2) 0
    overflow: auto

  // Une page « filled » fait défiler elle-même son contenu : ici, rien ne dépasse
  &:has(.app-page.is-filled) > :deep(* > * > .n-scrollbar-content)
    &,
    > .scroll-layout-content
      height: 100%
      box-sizing: border-box

    > .scroll-layout-content
      padding-bottom: 0

  // Rien ne passe sous le bas de la page : le fondu flouterait son contenu
  &:has(.app-page.is-fixed:not(.has-bottom-bar)):after
    display: none

  &:has(.app-page.is-fixed.has-bottom-bar) > :deep(* > * > .n-scrollbar-content)
    height: calc(100% + var(--bottom-bar-room))
</style>
