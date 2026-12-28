<script setup>
import { getNaiveOverrideTheme, getNaiveTheme, Loader, preferedOsTheme, Timer } from "@/appUtils";
import { notifyWindowReady } from "@/api/app";
import { onThemeChanged } from "@/api/window";
import SFlex from "@/components/c/sFlex.vue";
import SLayout from "@/components/c/sLayout.vue";
import SLayoutSider from "@/components/c/sLayoutSider.vue";
import ChipMark from "@/components/Identity/ChipMark.vue";
import { useRemoteStore } from "@/stores/remote";
import { useSystemStore } from "@/stores/system";
import { useUserStore } from "@/stores/user";
import { setLocale } from "@/i18n";
import {
  dateEnUS,
  dateFrFR,
  enUS,
  frFR,
  NConfigProvider,
  NGlobalStyle,
  NLoadingBarProvider,
  NMessageProvider,
} from "naive-ui";
import { computed, onBeforeMount, onBeforeUnmount, onMounted, reactive, ref, watch } from "vue";
import { useI18n } from "vue-i18n";
import AppHeaderMenu from "@/components/Layouts/AppHeaderMenu.vue";
import AppMenu from "@/components/Layouts/AppMenu.vue";
import LoaderSpinner from "@/components/LoaderSpinner.vue";
import AppScrollLayout from "@/components/Layouts/AppScrollLayout.vue";

const PRE_TIMEOUT_TIME = 7000;
const TIMEOUT_TIME = 15000;

const loaders = reactive({
  initial: new Loader(),
});
const { t, locale } = useI18n();
const system = useSystemStore();
const remote = useRemoteStore();
const user = useUserStore();
const keepAliveBlacklist = [];
const initStartTimer = reactive(new Timer());
const showLoadingHints = computed(() => {
  return (
    initStartTimer.elapsedTime > PRE_TIMEOUT_TIME &&
    initStartTimer.elapsedTime < TIMEOUT_TIME - 1000
  );
});
const menuConfig = reactive({
  collapsedWidth: 64,
});
const naiveLocale = computed(() => (locale.value === "fr" ? frFR : enUS));
const naiveDateLocale = computed(() => (locale.value === "fr" ? dateFrFR : dateEnUS));
const theme = ref(getNaiveTheme());
const themeOverride = ref(getNaiveOverrideTheme());

function setAppTheme(newTheme) {
  theme.value = getNaiveTheme(newTheme);
  themeOverride.value = getNaiveOverrideTheme(newTheme);
  // Variables CSS de l'identité (assets/css/identity.css)
  document.documentElement.dataset.metrxTheme =
    newTheme === "system" ? preferedOsTheme() : newTheme;
}

watch(
  () => user.settings.theme,
  value => {
    setAppTheme(value);
    user.settings.osTheme = preferedOsTheme();
  },
  { immediate: true }
);

watch(() => user.desktop.language, setLocale);

watch(
  () => initStartTimer.elapsedTime,
  value => {
    if (value > TIMEOUT_TIME) {
      window.location.reload();
    }
  }
);

let unlistenThemeChanged = null;

onThemeChanged(theme => {
  // Un thème choisi dans les paramètres ne suit pas celui du système
  if (user.settings.theme === "system") {
    setAppTheme(theme);
  }
  user.settings.osTheme = theme;
}).then(unlisten => {
  unlistenThemeChanged = unlisten;
});

onBeforeMount(() => {
  loaders.initial.start();
});

onMounted(async () => {
  notifyWindowReady();
  initStartTimer.start();
  await system.init();
  // Le partage est un plus : s'il échoue, les mesures de cette machine s'affichent quand même
  await remote.init().catch(error => console.error("[remote]", error));
  initStartTimer.stop();
  loaders.initial.stop();
});

onBeforeUnmount(() => {
  unlistenThemeChanged?.();
  system.destroy();
});
</script>

<template>
  <n-config-provider
    :date-locale="naiveDateLocale"
    :locale="naiveLocale"
    :theme="theme"
    :theme-overrides="themeOverride"
    inline-theme-disabled>
    <n-loading-bar-provider>
      <n-message-provider :keep-alive-on-hover="true" :max="5" placement="bottom">
        <s-flex class="main-view" vertical>
          <app-header-menu :ready="!loaders.initial.loading" />
          <transition mode="out-in">
            <s-flex v-if="loaders.initial.loading" class="tw:grow">
              <div class="loading-view tw:fixed tw:size-full">
                <loader-spinner :size-ratio="7">
                  <s-flex align="center" class="loader-title" vertical>
                    <chip-mark :size="220" class="loader-img" closed />
                    <span>{{ t("loading.starting") }}</span>
                    <transition name="insert">
                      <span v-if="showLoadingHints">{{ t("loading.slow") }}</span>
                    </transition>
                  </s-flex>
                </loader-spinner>
              </div>
            </s-flex>
            <s-layout v-else>
              <s-layout has-sider position="absolute">
                <transition name="insert-side">
                  <s-layout-sider
                    v-if="user.settings.showSideMenu"
                    :collapsed="user.settings.sideMenuCollapsed"
                    :collapsed-width="menuConfig.collapsedWidth"
                    bordered
                    collapse-mode="width"
                    default-collapsed
                    show-trigger="bar"
                    width="20em"
                    @collapse="user.settings.sideMenuCollapsed = true"
                    @expand="user.settings.sideMenuCollapsed = false">
                    <app-menu
                      :collapsed="user.settings.sideMenuCollapsed"
                      :collapsed-width="menuConfig.collapsedWidth"
                      mode="vertical" />
                  </s-layout-sider>
                </transition>
                <app-scroll-layout>
                  <div
                    :class="{ 'more-padding': user.settings.showSideMenu }"
                    class="router-wrapper">
                    <router-view v-slot="{ Component }" class="router-view">
                      <transition mode="out-in" name="view-ios">
                        <keep-alive :exclude="keepAliveBlacklist">
                          <component :is="Component" />
                        </keep-alive>
                      </transition>
                    </router-view>
                  </div>
                </app-scroll-layout>
              </s-layout>
            </s-layout>
          </transition>
        </s-flex>
      </n-message-provider>
    </n-loading-bar-provider>
    <n-global-style />
  </n-config-provider>
</template>

<style lang="sass">
@use "assets/css/animations"

.main-view
  container: window / size
  height: 100vh
  gap: unset !important
  background: var(--mx-bg)

.router-wrapper
  transition: padding animations.$default-duration animations.$timing-function
  padding: 0 1.25em

  &.more-padding
    padding: 0 2em

  &:has(> .app-page.is-filled)
    height: 100%

.loading-view
  display: flex
  justify-content: center
  align-items: center

  .loader-title
    font-family: var(--mx-font-display)

  .loader-img
    z-index: -1
    position: absolute
    inset: 0
    margin: auto
    filter: blur(8px)
    opacity: .3
</style>
