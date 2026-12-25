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
  <div class="about" @pointerleave="gaze = GAZE_REST" @pointermove="followPointer">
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

    <div class="about-details">
      <section>
        <h2>{{ t("about.versions") }}</h2>
        <versions />
      </section>
      <section>
        <h2>{{ t("about.builtWith") }}</h2>
        <n-flex :size="[18, 4]">
          <n-a v-for="link in LINKS" :key="link.href" :href="link.href" target="_blank">
            {{ link.label }}
          </n-a>
        </n-flex>
      </section>
      <section v-if="user.isEnvDev">
        <h2>{{ t("common.devEnvironment") }}</h2>
        <i18n-t keypath="about.devToolsHint" scope="global" tag="p">
          <template #shortcut>
            <n-tag v-if="isMacos" :bordered="false" size="small">⌘ + ⌥ + i</n-tag>
            <n-tag v-else :bordered="false" size="small">CTRL + SHIFT + i</n-tag>
          </template>
        </i18n-t>
      </section>
      <section>
        <h2>{{ t("about.refreshTitle") }}</h2>
        <i18n-t keypath="about.refreshHint" scope="global" tag="p">
          <template #shortcut>
            <n-tag v-if="isMacos" :bordered="false" size="small">⌘ + r</n-tag>
            <n-tag v-else :bordered="false" size="small">CTRL + r</n-tag>
          </template>
        </i18n-t>
        <p>{{ t("about.osTheme", { theme: osThemeLabel }) }}</p>
      </section>
      <section>
        <h2>{{ t("about.legal.copyright", { year: currentYear }) }}</h2>
        <i18n-t keypath="about.legal.license" scope="global" tag="p">
          <template #license>
            <n-a :href="LICENSE_URL" target="_blank">{{ t("about.legal.licenseName") }}</n-a>
          </template>
        </i18n-t>
      </section>
    </div>
  </div>
</template>
<style lang="sass" scoped>
.about
  display: grid
  grid-template-columns: minmax(260px, 5fr) 6fr
  align-items: center
  gap: 32px 56px
  max-width: 960px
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

.about-details
  section
    padding: 16px 0

    & + section
      border-top: 1px solid var(--mx-line)

  h2
    margin: 0 0 6px
    font-size: 14px
    font-weight: 600

  p
    max-width: 60ch
    margin: 0
    color: var(--mx-muted)
    text-wrap: pretty

    & + p
      margin-top: 4px

@container window (max-width: 760px)
  .about
    grid-template-columns: minmax(0, 1fr)
</style>
