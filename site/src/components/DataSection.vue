<script setup lang="ts">
import { computed, ref, useTemplateRef } from "vue";
import ActionButton from "@/components/ActionButton.vue";
import PlaybackToggle from "@/components/PlaybackToggle.vue";
import SectionHeading from "@/components/SectionHeading.vue";
import { useAnimation } from "@/composables/useAnimation";
import { useSite } from "@/composables/useSite";
import { hardwareReadings, matches } from "@/utils/hardwareData";

const LETTER_SECONDS = 0.13;
const COPY_LABELS = { ready: 0, copied: 1, refused: 2 };

const { locale, text } = useSite();
const readings = hardwareReadings(locale);

const sectionRef = useTemplateRef("sectionRef");
const query = ref("");
const showKeys = ref(false);
const copyState = ref<keyof typeof COPY_LABELS>("ready");
/** Quelqu'un s'en sert : la démonstration ne tape plus rien */
const isTouched = ref(false);

const isSearching = computed(() => query.value.trim() !== "");
const found = computed(() => readings.filter(reading => matches(reading, query.value)));
const foundKeys = computed(() => new Set(found.value.map(({ key }) => key)));
const countText = computed(() => {
  const { countNone, countOne, countMany } = text.data;
  const count = found.value.length;
  if (count > 1) {
    return countMany.replace("{count}", String(count));
  }
  return count ? countOne : countNone;
});

function takeOver() {
  if (!isTouched.value) {
    isTouched.value = true;
    query.value = "";
  }
}

async function copy() {
  const values = Object.fromEntries(found.value.map(({ key, value }) => [key, value]));
  try {
    await navigator.clipboard.writeText(JSON.stringify(values, null, 2));
    copyState.value = "copied";
  } catch {
    copyState.value = "refused";
  }
  setTimeout(() => (copyState.value = "ready"), 1900);
}

let example = 0;
let typedCount = 0;
let untilNextLetter = 1.6;

/** Sans visiteur au clavier, la recherche se tape toute seule. */
function typeNext() {
  const word = text.data.examples[example % text.data.examples.length];
  if (typedCount < word.length) {
    typedCount += 1;
    query.value = word.slice(0, typedCount);
    untilNextLetter = typedCount === word.length ? 2.8 : LETTER_SECONDS;
  } else {
    query.value = "";
    typedCount = 0;
    example += 1;
    untilNextLetter = 1.1;
  }
}

useAnimation(sectionRef, ({ seconds }) => {
  if (!isTouched.value && seconds) {
    untilNextLetter -= seconds;
    if (untilNextLetter < 0) {
      typeNext();
    }
  }
});
</script>

<template>
  <section id="data" ref="sectionRef" class="data-section">
    <div class="data-page">
      <section-heading class="data-heading" :title="text.data.title" :text="text.data.text" />
      <div class="data-tools">
        <label class="data-search">
          <svg class="data-search-icon" viewBox="0 0 24 24" aria-hidden="true">
            <circle cx="10.5" cy="10.5" r="6.5" />
            <path d="M15.5 15.5L21 21" />
          </svg>
          <span class="data-search-label">{{ text.data.search }}</span>
          <input
            v-model="query"
            class="data-search-field"
            type="search"
            autocomplete="off"
            spellcheck="false"
            :placeholder="text.data.search"
            @focus="takeOver()" />
        </label>
        <action-button
          tone="night"
          :labels="[text.data.showKeys, text.data.showNames]"
          :current="Number(showKeys)"
          @click="showKeys = !showKeys" />
        <action-button
          tone="night"
          :labels="[text.data.copy, text.data.copied, text.data.refused]"
          :current="COPY_LABELS[copyState]"
          @click="copy()" />
        <playback-toggle />
      </div>
      <p class="data-count" :aria-live="isTouched ? 'polite' : 'off'">{{ countText }}</p>
    </div>
    <ul class="data-wall" :class="{ 'data-wall--searching': isSearching }">
      <li
        v-for="reading in readings"
        :key="reading.key"
        class="data-reading"
        :class="{ 'data-reading--found': isSearching && foundKeys.has(reading.key) }">
        <span class="data-reading-name">{{ showKeys ? reading.key : reading.label }}</span>
        <b class="data-reading-value">{{ reading.value }}</b>
      </li>
    </ul>
  </section>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/variables";

.data-section {
  @include mixins.section;

  padding-bottom: 0;
  overflow: clip;
  background: variables.$night;
  color: variables.$night-text;
}

.data-page {
  @include mixins.page;
}

.data-heading :deep(p) {
  color: variables.$night-soft;
}

.data-tools {
  @include mixins.controls;
}

.data-search {
  position: relative;
  display: flex;
  flex: 1 1 300px;
  align-items: center;
  max-width: 520px;
}

.data-search-label {
  @include mixins.visually-hidden;
}

.data-search-icon {
  position: absolute;
  left: 18px;
  width: 24px;
  fill: none;
  stroke: currentcolor;
  stroke-width: 2.4;
  stroke-linecap: round;
}

.data-search-field {
  width: 100%;
  height: 54px;
  padding: 0 18px 0 54px;
  border: 0;
  border-radius: 15px;
  background: variables.$night-field;
  color: #fff;
  font: 500 18px variables.$text-font;

  &::placeholder {
    color: variables.$night-soft;
    opacity: 1;
  }

  &:focus {
    outline: 3px solid variables.$bright;
    outline-offset: 0;
  }

  &::-webkit-search-cancel-button {
    display: none;
  }
}

.data-section .data-count {
  margin-top: 18px;
  color: variables.$night-soft;
  font-size: 16px;
}

.data-wall {
  display: flex;
  flex-wrap: wrap;
  gap: 0 34px;
  justify-content: center;
  padding: 26px variables.$gutter 90px;
}

.data-reading {
  display: flex;
  gap: 10px;
  align-items: baseline;
  padding: 5px 0;
  transition:
    opacity 0.4s,
    color 0.3s;
}

.data-reading-name {
  color: #9fbabf;
  font-size: 15px;
  font-weight: 500;
  white-space: nowrap;
  transition: color 0.3s;
}

.data-reading-value {
  @include mixins.figure(27px, 1.55);
}

.data-wall--searching .data-reading:not(.data-reading--found) {
  opacity: 0.13;
}

.data-reading--found {
  color: variables.$bright;

  .data-reading-name {
    color: variables.$night-text;
  }
}

@media (max-width: variables.$narrow) {
  .data-wall {
    gap: 0 22px;
  }

  .data-reading-name {
    font-size: 14px;
  }

  .data-reading-value {
    font-size: 21px;
  }

  // Le mur entier ferait défiler trop longtemps
  .data-reading:nth-child(n + 31):not(.data-reading--found) {
    display: none;
  }
}
</style>
