<script setup>
import { currentPlatform, openDevTools } from "@/api/app";
import { close, getGnomeButtonPosition, minimize, toggleMaximize } from "@/api/window";
import SButton from "@/components/c/sButton.vue";
import SButtonGroup from "@/components/c/sButtonGroup.vue";
import SLayoutHeader from "@/components/c/sLayoutHeader.vue";
import SPopover from "@/components/c/sPopover.vue";
import SSpace from "@/components/c/sSpace.vue";
import SSwitch from "@/components/c/sSwitch.vue";
import STag from "@/components/c/sTag.vue";
import SText from "@/components/c/sText.vue";
import ChipMark from "@/components/Identity/ChipMark.vue";
import WordMark from "@/components/Identity/WordMark.vue";
import AppMenu from "@/components/Layouts/AppMenu.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import { useBugReport } from "@/composables/useBugReport";
import { useGaze } from "@/composables/useGaze";
import { useMachineState } from "@/composables/useMachineState";
import { useUserStore } from "@/stores/user";
import Updater from "@/Updater.vue";
import { computed, onMounted, ref } from "vue";
import { useI18n } from "vue-i18n";

const props = defineProps({
  // L'app a fini de démarrer : le menu et les actions s'affichent, la puce ouvre l'œil
  ready: {
    type: Boolean,
    default: false,
  },
});

const user = useUserStore();
const { t } = useI18n();
const { bugReportUrl } = useBugReport();
const { sentence, detail, level, focus } = useMachineState();
const chip = ref(null);
const { gaze } = useGaze(chip, focus);
const gnomeButtonPosition = ref(null);

onMounted(async () => {
  if (currentPlatform === "linux") {
    try {
      gnomeButtonPosition.value = await getGnomeButtonPosition();
    } catch (error) {
      console.error("Impossible de récupérer la position des boutons GNOME:", error);
    }
  }
});

const windowControls = computed(() => {
  return {
    show: currentPlatform === "windows" || currentPlatform === "linux",
    position: getWindowControlsPosition(currentPlatform),
  };
});

function getWindowControlsPosition(platform) {
  switch (platform) {
    case "linux":
      // Utiliser la valeur GNOME détectée, ou position par défaut si non disponible
      return gnomeButtonPosition.value || "right";
    case "windows":
    default:
      return "right";
  }
}

const themeSelector = computed({
  get: () => user.settings.theme === "dark",
  set: value => {
    user.settings.theme = value ? "dark" : "light";
  },
});
</script>

<template>
  <s-layout-header
    :class="{
      'is-mac': currentPlatform === 'macos',
      'controls-left': windowControls.position === 'left',
      'with-background': user.settings.showSideMenu,
    }"
    :bordered="user.settings.showSideMenu"
    class="header-view"
    data-tauri-drag-region="deep">
    <s-popover :disabled="!props.ready" placement="bottom-start" style="max-width: 24em">
      <template #trigger>
        <div ref="chip" class="header-brand">
          <chip-mark :closed="!props.ready" :gaze="gaze" :level="level" :size="26" alive />
          <word-mark :height="13" class="brand-name" />
        </div>
      </template>
      <s-text strong>{{ sentence }}</s-text>
      <br />
      <s-text depth="3">{{ detail }}</s-text>
    </s-popover>

    <transition name="fade-y">
      <app-menu
        v-if="props.ready && !user.settings.showSideMenu"
        :class="{ 'with-labels': user.settings.showMenuLabels }"
        :labels="user.settings.showMenuLabels"
        class="header-menu" />
    </transition>

    <div class="header-actions">
      <template v-if="props.ready">
        <transition name="fade-y">
          <s-switch
            v-if="user.settings.theme !== 'system'"
            v-model:value="themeSelector"
            :aria-label="t('header.darkTheme')">
            <template #checked>
              <app-icon name="moon-filled" size="1em" />
            </template>
            <template #unchecked>
              <app-icon name="sun-filled" size="1em" />
            </template>
          </s-switch>
        </transition>
        <s-popover trigger="hover">
          <template #trigger>
            <s-button
              :aria-label="t('header.reportIssue')"
              :focusable="false"
              :href="bugReportUrl"
              class="report-button"
              quaternary
              size="small"
              tag="a"
              target="_blank"
              @click.right="openDevTools()">
              <template #icon>
                <app-icon name="bug-filled" />
              </template>
            </s-button>
          </template>
          <s-space align="center" size="small">
            <app-icon name="brand-github" />
            {{ t("header.reportIssue") }}
          </s-space>
        </s-popover>
        <s-tag v-if="user.isEnvDev" type="primary">
          <s-popover trigger="hover">
            <template #trigger>
              <app-icon name="crane" />
            </template>
            {{ t("common.devEnvironment") }}
          </s-popover>
        </s-tag>
        <updater />
      </template>
    </div>

    <s-button-group v-if="windowControls.show" class="header-controls">
      <s-button
        :aria-label="t('header.minimize')"
        :focusable="false"
        quaternary
        @click="minimize()">
        <template #icon>
          <app-icon name="minus" />
        </template>
      </s-button>
      <s-button
        :aria-label="t('header.maximize')"
        :focusable="false"
        quaternary
        @click="toggleMaximize()">
        <template #icon>
          <app-icon name="square" size=".75em" />
        </template>
      </s-button>
      <s-button :aria-label="t('header.close')" :focusable="false" quaternary @click="close()">
        <template #icon>
          <app-icon name="x" />
        </template>
      </s-button>
    </s-button-group>
  </s-layout-header>
</template>

<style lang="sass" scoped>
.header-view
  display: flex
  align-items: stretch
  flex-shrink: 0
  height: 48px
  padding-left: calc(env(titlebar-area-x, 0px) + 16px)
  user-select: none

  &:not(.with-background)
    background: transparent

  // Place des boutons rouge, jaune et vert de macOS (voir src-tauri/src/window.rs)
  &.is-mac
    padding-left: 88px

  &.controls-left
    padding-left: 0

.header-brand
  display: flex
  align-items: center
  gap: 10px
  padding-right: 14px
  color: var(--mx-text)

.header-menu
  width: auto

  // Naive UI range dans « … » les entrées qui dépassent de la place restante
  &.with-labels
    flex: 1 1 0
    min-width: 0

.header-actions
  display: flex
  align-items: center
  gap: 6px
  margin-left: auto
  padding: 0 10px

.header-controls
  :deep(.n-button)
    width: 46px
    height: 100% !important
    border-radius: 0

.controls-left .header-controls
  flex-direction: row-reverse
  order: -1
  margin-right: 14px

@container window (max-width: 1060px)
  .header-actions
    gap: 4px
    padding: 0 6px

@container window (max-width: 720px)
  .brand-name
    display: none

  .header-controls :deep(.n-button)
    width: 38px

@container window (max-width: 560px)
  .header-view:not(.is-mac, .controls-left)
    padding-left: 12px

  .header-brand
    padding-right: 4px

  .header-actions
    gap: 2px
    padding: 0 4px
</style>
