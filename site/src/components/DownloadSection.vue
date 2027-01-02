<script setup lang="ts">
import { ref, useTemplateRef } from "vue";
import ActionButton from "@/components/ActionButton.vue";
import ChipEye from "@/components/ChipEye.vue";
import TextLink from "@/components/TextLink.vue";
import { useAnimation } from "@/composables/useAnimation";
import { useSite } from "@/composables/useSite";
import { gazeToward, type Gaze } from "@/utils/chip";
import {
  APPIMAGE_DOWNLOAD_URL,
  DEB_DOWNLOAD_URL,
  LATEST_RELEASE_URL,
  MACOS_DOWNLOAD_URL,
  WINDOWS_DOWNLOAD_URL,
} from "@/utils/links";

const { text } = useSite();
const { windows, macos, linux } = text.download;
const linuxParts = linux.text.split(/(\{\w+\})/);

const sectionRef = useTemplateRef("sectionRef");
const eyeRef = useTemplateRef("eyeRef");
const gaze = ref<Gaze>([0, 0.35]);
const lid = ref(0.5);
let watched: Element | undefined;

/** L'œil regarde le bouton qu'on s'apprête à presser. */
function watchButton(event: Event) {
  watched = event.currentTarget as Element;
}

function lookAway() {
  watched = undefined;
}

useAnimation(sectionRef, ({ time }) => {
  if (watched && eyeRef.value) {
    const { left, width, top } = watched.getBoundingClientRect();
    gaze.value = gazeToward(eyeRef.value, left + width / 2, top);
    lid.value = 0;
  } else {
    gaze.value = [Math.sin(time * 0.7) * 0.9, 0.35];
    lid.value = 0.5;
  }
});
</script>

<template>
  <section id="download" ref="sectionRef" class="download-section">
    <div class="download-page">
      <div class="download-heading">
        <div>
          <h2 class="download-title">{{ text.download.title }}</h2>
          <p class="download-text">{{ text.download.text }}</p>
        </div>
        <div ref="eyeRef" class="download-eye"><chip-eye :gaze="gaze" :lid="lid" /></div>
      </div>
      <div class="download-systems">
        <div>
          <action-button
            class="download-button"
            tone="ink"
            :href="WINDOWS_DOWNLOAD_URL"
            :labels="[windows.name, windows.action]"
            @pointerenter="watchButton($event)"
            @pointerleave="lookAway()"
            @focus="watchButton($event)"
            @blur="lookAway()" />
          <p class="download-details">{{ windows.text }}</p>
        </div>
        <div>
          <action-button
            class="download-button"
            tone="ink"
            :href="MACOS_DOWNLOAD_URL"
            :labels="[macos.name, macos.action]"
            @pointerenter="watchButton($event)"
            @pointerleave="lookAway()"
            @focus="watchButton($event)"
            @blur="lookAway()" />
          <p class="download-details">{{ macos.text }}</p>
        </div>
        <div>
          <action-button
            class="download-button"
            tone="ink"
            :href="LATEST_RELEASE_URL"
            :labels="[linux.name, linux.action]"
            @pointerenter="watchButton($event)"
            @pointerleave="lookAway()"
            @focus="watchButton($event)"
            @blur="lookAway()" />
          <p class="download-details">
            <template v-for="part in linuxParts" :key="part">
              <text-link v-if="part === '{deb}'" class="download-link" :href="DEB_DOWNLOAD_URL">
                {{ linux.deb }}
              </text-link>
              <text-link
                v-else-if="part === '{appimage}'"
                class="download-link"
                :href="APPIMAGE_DOWNLOAD_URL">
                {{ linux.appimage }}
              </text-link>
              <span v-else v-text="part"></span>
            </template>
          </p>
        </div>
      </div>
    </div>
  </section>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/variables";

.download-section {
  @include mixins.section;

  padding-block: clamp(70px, 12vh, 130px);
  background: variables.$bright;
  color: variables.$deep;
}

.download-page {
  @include mixins.page;
}

.download-heading {
  display: flex;
  gap: 30px;
  align-items: center;
  justify-content: space-between;

  @media (max-width: variables.$narrow) {
    align-items: flex-start;
  }
}

.download-title {
  max-width: 7em;
  font-size: clamp(46px, 7.4vw, 118px);
}

.download-text {
  margin-top: 18px;
}

.download-eye {
  flex: none;
  width: clamp(110px, 21vw, 300px);
}

.download-systems {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 26px 20px;
  margin-top: 46px;

  @media (max-width: variables.$narrow) {
    grid-template-columns: minmax(0, 1fr);
  }
}

.download-button {
  width: 100%;
  min-height: 64px;
  font-size: 19px;
}

.download-section .download-details {
  margin-top: 12px;
  font-size: 17px;

  @media (max-width: variables.$narrow) {
    font-size: 16px;
  }
}

.download-link {
  --link: #{variables.$deep};
  --link-hover: #fff;
}
</style>
