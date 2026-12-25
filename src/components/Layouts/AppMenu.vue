<script setup>
import { renderAppIcon } from "@/appUtils";
import SMenu from "@/components/c/sMenu.vue";
import appMenuOptions from "@/models/appMenuOptions";
import { computed, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";

/** Menu principal, dans la barre du haut ou sur le côté. */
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
const currentPage = computed(() => router.currentRoute.value.name ?? null);

const menu = ref(null);
const pins = ref(null);

function placePins() {
  const root = menu.value.$el;
  const selected = root.querySelector(".n-menu-item-content--selected");
  if (!selected) {
    pins.value = null;
    return;
  }
  const from = root.getBoundingClientRect();
  const to = selected.getBoundingClientRect();
  pins.value = {
    "--pins-x": `${to.left - from.left + to.width / 2}px`,
    "--pins-y": `${to.top - from.top + to.height / 2}px`,
  };
}

watch(currentPage, placePins, { flush: "post" });

// La langue et la largeur de la fenêtre changent la taille des entrées
const resizeObserver = new ResizeObserver(placePins);

onMounted(() => {
  const root = menu.value.$el;
  [root, ...root.querySelectorAll(".n-menu-item")].forEach(el => resizeObserver.observe(el));
});
onBeforeUnmount(() => resizeObserver.disconnect());
</script>

<template>
  <s-menu
    ref="menu"
    :class="[`menu-${props.mode}`, { 'with-pins': pins }]"
    :collapsed="props.collapsed"
    :collapsed-icon-size="22"
    :collapsed-width="props.collapsedWidth"
    :icon-size="props.mode === 'vertical' ? 22 : 18"
    :mode="props.mode"
    :options="menuOptions"
    :render-icon="renderAppIcon"
    :style="pins"
    :value="currentPage"
    @update:value="router.push({ name: $event })" />
</template>

<style lang="sass" scoped>
$pin: linear-gradient(var(--mx-brand) 0 0)

// La page ouverte porte trois broches, comme la puce. Elles glissent d'une page à l'autre
.with-pins
  position: relative

  &::after
    content: ""
    position: absolute
    pointer-events: none
    transition: transform .3s cubic-bezier(.4, 0, .2, 1)

.menu-vertical::after
  left: 4px
  top: -13px
  width: 4px
  height: 26px
  transform: translateY(var(--pins-y))
  background: $pin 0 0 / 100% 6px no-repeat, $pin 0 50% / 100% 6px no-repeat, $pin 0 100% / 100% 6px no-repeat

.menu-horizontal::after
  left: -13px
  bottom: 0
  width: 26px
  height: 4px
  transform: translateX(var(--pins-x))
  background: $pin 0 0 / 6px 100% no-repeat, $pin 50% 0 / 6px 100% no-repeat, $pin 100% 0 / 6px 100% no-repeat

.menu-horizontal
  height: 100%

  :deep(.n-menu-item)
    height: 100%

  :deep(.n-menu-item-content)
    padding: 0 12px

  :deep(.n-menu-item-content__icon)
    margin-right: 7px !important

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
</style>
