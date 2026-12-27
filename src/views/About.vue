<script setup>
import { currentPlatform } from "@/api/app";
import SA from "@/components/c/sA.vue";
import SAlert from "@/components/c/sAlert.vue";
import SButton from "@/components/c/sButton.vue";
import SCard from "@/components/c/sCard.vue";
import SFlex from "@/components/c/sFlex.vue";
import SGrid from "@/components/c/sGrid.vue";
import SGridItem from "@/components/c/sGridItem.vue";
import STag from "@/components/c/sTag.vue";
import SText from "@/components/c/sText.vue";
import ChipMark from "@/components/Identity/ChipMark.vue";
import WordMark from "@/components/Identity/WordMark.vue";
import LoaderSpinner from "@/components/LoaderSpinner.vue";
import AppIcon from "@/components/Utils/AppIcon.vue";
import Versions from "@/components/Versions.vue";
import { useBugReport } from "@/composables/useBugReport";
import { LICENSE_URL, REPOSITORY_URL } from "@/models/repository";
import { useSystemStore } from "@/stores/system";
import { useUserStore } from "@/stores/user";
import { useOsTheme } from "naive-ui";
import { computed, ref } from "vue";
import { useI18n } from "vue-i18n";

const LINKS = [
  { label: "Tauri", href: "https://tauri.app" },
  { label: "Bun", href: "https://bun.sh" },
  { label: "Vue.js", href: "https://vuejs.org/guide/introduction.html" },
  { label: "SystemInformation.io", href: "https://systeminformation.io/general.html" },
  { label: "Naive UI", href: "https://www.naiveui.com" },
  { label: "Tabler Icons", href: "https://tabler.io/icons" },
  { label: "Chart.js", href: "https://www.chartjs.org" },
];
const GAZE_REST = { x: 0.8, y: -0.8 };

const osThemeRef = useOsTheme();
const system = useSystemStore();
const user = useUserStore();
const { bugReportUrl } = useBugReport();
const chip = ref(null);
const gaze = ref(GAZE_REST);
const { t } = useI18n();
const currentYear = new Date().getFullYear();
const osThemeLabel = computed(() => {
  switch (osThemeRef.value) {
    case "dark":
      return t("about.themeDark");
    case "light":
      return t("about.themeLight");
    default:
      return null;
  }
});
const isMacos = computed(() => {
  return currentPlatform === "macos";
});

/** L'œil de la puce suit le pointeur */
function followPointer(event) {
  const box = chip.value.getBoundingClientRect();
  const x = event.clientX - (box.left + box.width / 2);
  const y = event.clientY - (box.top + box.height / 2);
  const reach = Math.max(120, Math.hypot(x, y));

  gaze.value = { x: x / reach, y: y / reach };
}
</script>
<template>
  <div class="about" @pointerleave="gaze = GAZE_REST" @pointermove="followPointer">
    <s-grid :x-gap="40" :y-gap="24" cols="1 760:2" class="about-grid" responsive="self">
      <s-grid-item>
        <s-flex :size="0" align="center" vertical>
          <loader-spinner :size-ratio="4" lap-duration="2s">
            <div ref="chip">
              <chip-mark :gaze="gaze" :size="140" alive />
            </div>
          </loader-spinner>
          <word-mark :height="32" class="about-name" />
          <s-text class="mx-figure about-version" depth="3">{{ system.app.version }}</s-text>
          <p class="about-tagline">{{ t("about.tagline") }}</p>
          <s-flex justify="center">
            <s-button :href="REPOSITORY_URL" tag="a" target="_blank" type="primary">
              <template #icon>
                <app-icon name="brand-github" />
              </template>
              {{ t("about.legal.sourceCode") }}
            </s-button>
            <s-button :href="bugReportUrl" tag="a" target="_blank">
              <template #icon>
                <app-icon name="bug-filled" />
              </template>
              {{ t("about.reportBug") }}
            </s-button>
          </s-flex>
        </s-flex>
      </s-grid-item>

      <s-grid-item>
        <s-flex size="large" vertical>
          <versions />
          <s-flex :size="[18, 4]">
            <s-a v-for="link in LINKS" :key="link.href" :href="link.href" target="_blank">
              {{ link.label }}
            </s-a>
          </s-flex>
          <s-alert v-if="user.isEnvDev" type="info">
            <template #header>
              <span>{{ t("common.devEnvironment") }}</span>
            </template>
            <template #default>
              <i18n-t keypath="about.devToolsHint" scope="global" tag="span">
                <template #shortcut>
                  <s-tag v-if="isMacos">⌘ + ⌥ + i</s-tag>
                  <s-tag v-else>CTRL + SHIFT + i</s-tag>
                </template>
              </i18n-t>
            </template>
          </s-alert>
          <s-alert type="info">
            <template #header>{{ t("about.refreshTitle") }}</template>
            <template #default>
              <i18n-t keypath="about.refreshHint" scope="global" tag="span">
                <template #shortcut>
                  <s-tag v-if="isMacos">⌘ + r</s-tag>
                  <s-tag v-else>CTRL + r</s-tag>
                </template>
              </i18n-t>
            </template>
          </s-alert>
          <s-card size="small">{{ t("about.osTheme", { theme: osThemeLabel }) }}</s-card>
          <s-card size="small">
            <s-flex size="small" vertical>
              <s-text strong>{{ t("about.legal.copyright", { year: currentYear }) }}</s-text>
              <i18n-t keypath="about.legal.license" scope="global" tag="span">
                <template #license>
                  <s-a :href="LICENSE_URL" target="_blank">{{ t("about.legal.licenseName") }}</s-a>
                </template>
              </i18n-t>
            </s-flex>
          </s-card>
        </s-flex>
      </s-grid-item>
    </s-grid>
  </div>
</template>
<style lang="sass" scoped>
.about
  display: grid
  max-width: 1040px
  // La hauteur visible : la fenêtre, moins la barre du haut et les marges de la zone qui défile
  min-height: calc(100cqh - 48px - 3em)
  margin: 0 auto
  padding: 24px 0
  box-sizing: border-box
  align-content: center

  :deep(.about-grid)
    align-items: center

.about-name
  margin-top: 28px

.about-version
  margin-top: 12px
  font-size: 20px

.about-tagline
  margin: 14px 0 20px
  font-size: 15px
</style>
