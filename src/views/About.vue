<script setup>
import { currentPlatform } from "@/api/app";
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
  <n-grid
    :x-gap="40"
    :y-gap="24"
    class="about"
    cols="1 760:2"
    responsive="self"
    @pointerleave="gaze = GAZE_REST"
    @pointermove="followPointer">
    <n-gi>
      <n-flex :size="0" align="center" vertical>
        <loader-spinner :size-ratio="4" lap-duration="2s">
          <div ref="chip">
            <chip-mark :gaze="gaze" :size="140" alive />
          </div>
        </loader-spinner>
        <word-mark :height="32" class="about-name" />
        <n-text class="mx-figure about-version" depth="3">{{ system.app.version }}</n-text>
        <p class="about-tagline">{{ t("about.tagline") }}</p>
        <n-flex justify="center">
          <n-button :href="REPOSITORY_URL" tag="a" target="_blank" type="primary">
            <template #icon>
              <app-icon name="brand-github" />
            </template>
            {{ t("about.legal.sourceCode") }}
          </n-button>
          <n-button :href="bugReportUrl" tag="a" target="_blank">
            <template #icon>
              <app-icon name="bug-filled" />
            </template>
            {{ t("about.reportBug") }}
          </n-button>
        </n-flex>
      </n-flex>
    </n-gi>

    <n-gi>
      <n-flex size="large" vertical>
        <versions />
        <n-flex :size="[18, 4]">
          <n-a v-for="link in LINKS" :key="link.href" :href="link.href" target="_blank">
            {{ link.label }}
          </n-a>
        </n-flex>
        <n-alert v-if="user.isEnvDev" type="info">
          <template #header>
            <span>{{ t("common.devEnvironment") }}</span>
          </template>
          <template #default>
            <i18n-t keypath="about.devToolsHint" scope="global" tag="span">
              <template #shortcut>
                <n-tag v-if="isMacos" :bordered="false">⌘ + ⌥ + i</n-tag>
                <n-tag v-else :bordered="false">CTRL + SHIFT + i</n-tag>
              </template>
            </i18n-t>
          </template>
        </n-alert>
        <n-alert type="info">
          <template #header>{{ t("about.refreshTitle") }}</template>
          <template #default>
            <i18n-t keypath="about.refreshHint" scope="global" tag="span">
              <template #shortcut>
                <n-tag v-if="isMacos" :bordered="false">⌘ + r</n-tag>
                <n-tag v-else :bordered="false">CTRL + r</n-tag>
              </template>
            </i18n-t>
          </template>
        </n-alert>
        <n-card size="small">{{ t("about.osTheme", { theme: osThemeLabel }) }}</n-card>
        <n-card size="small">
          <n-flex size="small" vertical>
            <n-text strong>{{ t("about.legal.copyright", { year: currentYear }) }}</n-text>
            <i18n-t keypath="about.legal.license" scope="global" tag="span">
              <template #license>
                <n-a :href="LICENSE_URL" target="_blank">{{ t("about.legal.licenseName") }}</n-a>
              </template>
            </i18n-t>
          </n-flex>
        </n-card>
      </n-flex>
    </n-gi>
  </n-grid>
</template>
<style lang="sass" scoped>
.about
  max-width: 1040px
  margin: 0 auto
  padding: 24px 0

.about-name
  margin-top: 28px

.about-version
  margin-top: 12px
  font-size: 20px

.about-tagline
  margin: 14px 0 20px
  font-size: 15px
</style>
