<script setup lang="ts">
import DashboardSection from "@/components/DashboardSection.vue";
import DataSection from "@/components/DataSection.vue";
import DownloadSection from "@/components/DownloadSection.vue";
import FamilySection from "@/components/FamilySection.vue";
import FaqSection from "@/components/FaqSection.vue";
import PrivacySection from "@/components/PrivacySection.vue";
import ProjectStory from "@/components/ProjectStory.vue";
import ReadingCompanion from "@/components/ReadingCompanion.vue";
import RemoteSection from "@/components/RemoteSection.vue";
import SiteFooter from "@/components/SiteFooter.vue";
import StoryJourney from "@/components/StoryJourney.vue";
import ThresholdSection from "@/components/ThresholdSection.vue";
import TraySection from "@/components/TraySection.vue";
import TrustSection from "@/components/TrustSection.vue";
import { providePlayback } from "@/composables/usePlayback";
import { provideSite } from "@/composables/useSite";
import type { Locale } from "@/utils/locale";

const { locale } = defineProps<{ locale: Locale }>();

provideSite(locale);
providePlayback();
</script>

<template>
  <reading-companion />
  <main>
    <story-journey />
    <dashboard-section />
    <remote-section />
    <threshold-section />
    <data-section />
    <tray-section />
    <privacy-section />
    <family-section />
    <project-story />
    <download-section />
    <trust-section />
    <faq-section />
  </main>
  <site-footer />
</template>
