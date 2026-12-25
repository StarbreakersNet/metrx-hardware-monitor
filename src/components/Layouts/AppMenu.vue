<script setup>
import { renderAppIcon } from "@/appUtils";
import appMenuOptions from "@/models/appMenuOptions";
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";

/** Menu principal, dans la barre du haut ou sur le côté. La page ouverte porte trois broches */
const props = defineProps({
  mode: {
    type: String,
    default: "horizontal",
  },
  collapsed: {
    type: Boolean,
    default: false,
  },
  collapsedWidth: {
    type: Number,
    default: 64,
  },
});

const router = useRouter();
const { t } = useI18n();
const menuOptions = computed(() => appMenuOptions(t));
</script>

<template>
  <n-menu
    :class="`menu-${props.mode}`"
    :collapsed="props.collapsed"
    :collapsed-icon-size="22"
    :collapsed-width="props.collapsedWidth"
    :icon-size="props.mode === 'vertical' ? 22 : 18"
    :mode="props.mode"
    :options="menuOptions"
    :render-icon="renderAppIcon"
    :value="router.currentRoute.value.name ?? null"
    class="app-menu"
    @update:value="router.push({ name: $event })" />
</template>

<style lang="sass" scoped>
$pin: linear-gradient(var(--mx-brand) 0 0)

.app-menu
  :deep(.n-menu-item-content)
    font-weight: 500

.menu-horizontal
  height: 100%

  :deep(.n-menu-item),
  :deep(.n-menu-item-content)
    height: 100%

  :deep(.n-menu-item-content)
    position: relative
    padding: 0 12px
    border: 0

  :deep(.n-menu-item-content__icon)
    margin-right: 7px !important

  :deep(.n-menu-item-content--selected::after)
    content: ""
    position: absolute
    left: 50%
    bottom: 0
    width: 26px
    height: 5px
    translate: -50% 0
    background: $pin 0 0 / 6px 100% no-repeat, $pin 50% 0 / 6px 100% no-repeat, $pin 100% 0 / 6px 100% no-repeat
    clip-path: inset(0 round 2px 2px 0 0)

@container window (max-width: 1060px)
  .menu-horizontal
    :deep(.n-menu-item-content)
      padding: 0 7px

    :deep(.n-menu-item-content__icon)
      margin-right: 5px !important

@container window (max-width: 930px)
  .menu-horizontal
    :deep(.n-menu-item-content-header)
      display: none

    :deep(.n-menu-item-content__icon)
      margin-right: 0 !important

.menu-vertical
  :deep(.n-menu-item-content--selected::after)
    content: ""
    position: absolute
    left: 0
    top: 50%
    width: 5px
    height: 26px
    translate: 0 -50%
    background: $pin 0 0 / 100% 6px no-repeat, $pin 0 50% / 100% 6px no-repeat, $pin 0 100% / 100% 6px no-repeat
    clip-path: inset(0 round 0 2px 2px 0)
</style>
