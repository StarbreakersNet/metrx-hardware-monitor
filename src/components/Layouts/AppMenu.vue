<script setup>
import { renderAppIcon } from "@/appUtils";
import SMenu from "@/components/c/sMenu.vue";
import STooltip from "@/components/c/sTooltip.vue";
import appMenuOptions from "@/models/appMenuOptions";
import { computed, h, onBeforeUnmount, onMounted, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import { useRouter } from "vue-router";

/** Menu principal, dans la barre du haut ou sur le côté. */
const props = defineProps({
  mode: {
    type: String,
    default: "horizontal",
  },
  /** Barre du haut : nom à côté de l'icône, ou au survol */
  labels: {
    type: Boolean,
    default: false,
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

// Dans la barre du haut, l'icône seule : le nom couvre l'entrée sans se voir et s'affiche au survol
function renderName({ label }) {
  return h(
    STooltip,
    { placement: "bottom" },
    { trigger: () => h("span", { class: "menu-name" }, label), default: () => label }
  );
}

const iconsOnly = computed(() => props.mode === "horizontal" && !props.labels);

const box = ref(null);
const pins = ref(null);

function placePins() {
  const root = box.value;
  // Sans place pour son entrée, la page ouverte est dans le menu « … », marqué child-active
  const selected = [
    ...root.querySelectorAll(".n-menu-item-content--selected, .n-menu-item-content--child-active"),
  ].find(el => el.offsetWidth);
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

// Le mode replié et la largeur de la fenêtre changent la taille des entrées
const resizeObserver = new ResizeObserver(placePins);

function observeItems() {
  resizeObserver.disconnect();
  [box.value, ...box.value.querySelectorAll(".n-menu-item, .n-submenu")].forEach(el =>
    resizeObserver.observe(el)
  );
}

onMounted(observeItems);
// Le menu est recréé quand les noms s'affichent ou se masquent
watch(iconsOnly, observeItems, { flush: "post" });
onBeforeUnmount(() => resizeObserver.disconnect());
</script>

<template>
  <div
    ref="box"
    :class="[`menu-${props.mode}`, { 'icons-only': iconsOnly, 'with-pins': pins }]"
    :style="pins">
    <s-menu
      :key="iconsOnly"
      :collapsed="props.collapsed"
      :collapsed-icon-size="22"
      :collapsed-width="props.collapsedWidth"
      :icon-size="props.mode === 'vertical' ? 22 : 20"
      :mode="props.mode"
      :options="menuOptions"
      :render-icon="renderAppIcon"
      :render-label="iconsOnly ? renderName : undefined"
      :responsive="props.mode === 'horizontal' && props.labels"
      :value="currentPage"
      @update:value="router.push({ name: $event })" />
  </div>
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

  :deep(:is(.n-menu, .v-overflow, .n-menu-item, .n-submenu, .n-submenu .n-menu-item-content))
    height: 100%

  :deep(.n-menu-item-content)
    padding: 0 12px

  :deep(.n-menu-item-content__icon)
    margin-right: 7px !important

.icons-only
  :deep(.n-menu-item-content__icon)
    margin-right: 0 !important

  :deep(.menu-name)
    position: absolute
    inset: 0
    overflow: hidden
    white-space: nowrap
    text-indent: 100%

// Les cinq noms tiennent ainsi à la taille de fenêtre par défaut
@container window (max-width: 1060px)
  .menu-horizontal:not(.icons-only)
    :deep(.n-menu-item-content)
      padding: 0 7px

    :deep(.n-menu-item-content__icon)
      margin-right: 5px !important

@container window (max-width: 720px)
  .icons-only :deep(.n-menu-item-content)
    padding: 0 7px
</style>
