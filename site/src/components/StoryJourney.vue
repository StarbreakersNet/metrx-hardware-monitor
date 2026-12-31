<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, shallowRef, useTemplateRef } from "vue";
import ActionButton from "@/components/ActionButton.vue";
import ChipEye from "@/components/ChipEye.vue";
import PlaybackToggle from "@/components/PlaybackToggle.vue";
import SiteNav from "@/components/SiteNav.vue";
import WindowBar from "@/components/WindowBar.vue";
import { useAnimation } from "@/composables/useAnimation";
import { usePointer } from "@/composables/usePointer";
import { useReducedMotion } from "@/composables/useReducedMotion";
import { useSite } from "@/composables/useSite";
import { REPOSITORY_URL } from "@/utils/links";
import { STORY_CARDS } from "@/utils/story/cards";
import { StoryEngine } from "@/utils/story/storyEngine";
import { formatNumber } from "@/utils/typography";

const NBSP = "\u00a0";

const { locale, text } = useSite();
const isReduced = useReducedMotion();
const pointer = usePointer();

const journeyRef = useTemplateRef("journeyRef");
const stageRef = useTemplateRef("stageRef");
const canvasRef = useTemplateRef("canvasRef");
const veilRef = useTemplateRef("veilRef");
const navRef = useTemplateRef("navRef");
const toggleRef = useTemplateRef("toggleRef");
const windowRef = useTemplateRef("windowRef");
const leadsRef = useTemplateRef("leadsRef");
const chaptersRef = useTemplateRef("chaptersRef");
const cardsRef = useTemplateRef("cardsRef");

const isBoardReady = ref(false);
const hasNoBoard = ref(false);
const flatEye = shallowRef<StoryEngine["eye"]>({ gaze: [0, 0], lid: 0.4 });

let engine: StoryEngine | undefined;
let observer: ResizeObserver | undefined;

function format(value: number, unit: (typeof STORY_CARDS)[number]["unit"]) {
  return unit === "gigabytes"
    ? `${formatNumber(value, 1, locale)}${NBSP}${text.units.gigabytes}`
    : `${formatNumber(value, 0, locale)}${NBSP}${unit}`;
}

/** La 3D arrive après la page : l'accueil se lit sans l'attendre. */
async function loadBoard(target: StoryEngine) {
  try {
    const { createBoard } = await import("@/utils/board/createBoard");
    target.setBoard(createBoard(canvasRef.value!));
    isBoardReady.value = true;
  } catch {
    hasNoBoard.value = true;
  }
}

onMounted(async () => {
  engine = new StoryEngine(
    {
      journey: journeyRef.value!,
      stage: stageRef.value!,
      canvas: canvasRef.value!,
      veil: veilRef.value!,
      nav: navRef.value!,
      toggle: toggleRef.value!,
      window: windowRef.value!,
      leads: leadsRef.value!,
      chapters: [...chaptersRef.value!.children] as HTMLElement[],
      cards: cardsRef.value!,
    },
    { format, pointer }
  );
  observer = new ResizeObserver(() => engine?.resize());
  observer.observe(stageRef.value!);
  loadBoard(engine);
  // Le texte prend sa hauteur définitive avec sa police
  await document.fonts.ready;
  engine.resize();
});

onBeforeUnmount(() => {
  observer?.disconnect();
  engine?.dispose();
});

useAnimation(
  stageRef,
  frame => {
    engine?.draw(frame, isReduced.value);
    if (engine && hasNoBoard.value) {
      flatEye.value = engine.eye;
    }
  },
  { runsWhenPaused: true }
);
</script>

<template>
  <section id="top" ref="journeyRef" class="story-journey">
    <div ref="stageRef" class="story-stage" data-hue="night">
      <canvas
        ref="canvasRef"
        class="story-board"
        :class="{ 'story-board--ready': isBoardReady }"
        aria-hidden="true"></canvas>
      <chip-eye v-if="hasNoBoard" class="story-flat-chip" v-bind="flatEye" />
      <div ref="veilRef" class="story-veil" aria-hidden="true"></div>
      <svg ref="leadsRef" class="story-leads" aria-hidden="true">
        <g v-for="card in STORY_CARDS" :key="card.key" class="story-lead">
          <path />
          <rect width="9" height="9" rx="2.6" />
        </g>
      </svg>
      <div ref="windowRef" class="story-window" aria-hidden="true"><window-bar /></div>
      <div class="story-cards" aria-hidden="true">
        <div v-for="card in STORY_CARDS" :key="card.key" ref="cardsRef" class="story-card">
          <small class="story-card-name">{{ text.readings[card.key] }}</small>
          <b class="story-card-value"></b>
          <svg class="story-card-curve" viewBox="0 0 100 34" preserveAspectRatio="none">
            <path />
          </svg>
        </div>
      </div>
      <div ref="navRef" class="story-nav"><site-nav /></div>
      <div ref="toggleRef" class="story-toggle">
        <playback-toggle class="story-toggle-button" />
      </div>
      <div ref="chaptersRef">
        <div class="story-chapter story-chapter--hero">
          <h1 class="story-hero-title">{{ text.hero.title }}</h1>
          <div>
            <p class="story-chapter-text">{{ text.hero.text }}</p>
            <div class="story-hero-actions">
              <action-button
                class="story-hero-button"
                tone="bright"
                href="#download"
                :labels="[text.hero.download, text.hero.downloadHint]" />
              <action-button
                class="story-hero-button"
                tone="outline"
                :href="REPOSITORY_URL"
                :labels="[text.hero.code, text.hero.codeHint]" />
              <playback-toggle class="story-hero-toggle" />
            </div>
          </div>
        </div>
        <div v-for="chapter in text.chapters" :key="chapter.title" class="story-chapter">
          <h2 class="story-chapter-title">{{ chapter.title }}</h2>
          <p class="story-chapter-text">{{ chapter.text }}</p>
        </div>
      </div>
    </div>
  </section>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/variables";

.story-journey {
  position: relative;
  height: calc(100vh + 7 * 112vh);
  background: variables.$night;
}

.story-stage {
  --ground: #{variables.$night};
  --text: #{variables.$night-text};
  --accent: #{variables.$bright};

  position: sticky;
  top: 0;
  isolation: isolate;
  height: 100vh;
  height: 100svh;
  overflow: clip;
  background: var(--ground);
  color: var(--text);
}

.story-board {
  position: absolute;
  inset: 0;
  display: block;
  width: 100%;
  height: 100%;
  opacity: 0;
  transition: opacity 0.6s;
}

.story-board--ready {
  opacity: 1;
}

.story-flat-chip {
  position: absolute;
  top: 12%;
  right: 8%;
  width: min(46vw, 46vh);
  color: var(--accent);
}

.story-veil {
  position: absolute;
  inset: 0;
  background: radial-gradient(
    108% 96% at 0% 108%,
    var(--ground) 38%,
    color-mix(in srgb, var(--ground) 84%, transparent) 54%,
    transparent 76%
  );
  pointer-events: none;
}

.story-veil--last {
  background: linear-gradient(
    0deg,
    var(--ground) 38%,
    color-mix(in srgb, var(--ground) 72%, transparent) 62%,
    color-mix(in srgb, var(--ground) 40%, transparent)
  );
}

.story-leads {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.story-lead {
  visibility: hidden;
  fill: var(--accent);

  path {
    fill: none;
    stroke: var(--accent);
    stroke-width: 2;
  }
}

.story-window {
  position: absolute;
  top: 0;
  left: 0;
  z-index: 1;
  border-radius: 24px;
  background: #fff;
  box-shadow:
    0 40px 90px -40px rgb(0 40 46 / 50%),
    0 0 0 1px variables.$line;
  color: variables.$ink;
  opacity: 0;
}

.story-cards {
  position: absolute;
  inset: 0;
  z-index: 2;
  pointer-events: none;
}

.story-card {
  position: absolute;
  top: 0;
  left: 0;
  width: 204px;
  padding: 13px 16px 12px;
  border-radius: 17px;
  background: var(--card);
  box-shadow: 0 18px 36px -20px rgb(0 20 24 / 55%);
  color: var(--text);
  visibility: hidden;
  will-change: transform;
}

.story-card-name {
  display: block;
  color: var(--soft);
  font-size: 14px;
  font-weight: 500;
  line-height: 1.3;
  white-space: nowrap;
}

.story-card-value {
  @include mixins.figure(33px);
}

.story-card-curve {
  display: block;
  width: 100%;
  height: 34px;
  margin-top: 5px;
  overflow: visible;

  path {
    fill: none;
    stroke: var(--accent);
    stroke-width: 2.5;
    stroke-linecap: round;
    stroke-linejoin: round;
    vector-effect: non-scaling-stroke;
  }
}

.story-stage[data-hue="live"],
.story-stage[data-hue="aqua"],
.story-stage[data-hue="warm"] {
  .story-card {
    --text: #{variables.$ink};
    --soft: #{variables.$soft};
    --accent: #{variables.$brand};
  }
}

.story-stage[data-hue="warm"] .story-card {
  --accent: #8a4b05;
}

.story-stage .story-card--hot {
  --accent: #{variables.$red};
  --soft: #6a1414;

  background: #fff4f1;
  color: variables.$red;

  .story-card-value {
    font-size: 46px;
  }
}

.story-nav {
  position: absolute;
  inset: 0 0 auto;
  z-index: 4;
}

.story-toggle {
  position: absolute;
  top: 19px;
  right: 86px;
  z-index: 4;
  opacity: 0;
  visibility: hidden;
  transition:
    opacity 0.3s,
    visibility 0.3s;
}

.story-toggle--shown {
  opacity: 1;
  visibility: visible;
}

.story-toggle-button {
  background: var(--ground);
  box-shadow: none;
}

.story-chapter {
  position: absolute;
  inset: auto 0 0;
  z-index: 3;
  display: grid;
  gap: 18px;
  padding: 0 variables.$gutter clamp(34px, 7vh, 76px);
  pointer-events: none;

  // Avant le premier dessin, seul l'accueil se voit
  &:not(.story-chapter--hero) {
    visibility: hidden;
  }

  &:not([inert]) :is(a, button) {
    pointer-events: auto;
  }
}

.story-chapter-title {
  max-width: 9.6em;
  font-size: clamp(40px, 6.1vw, 100px);
  line-height: 0.96;
}

.story-chapter-text {
  max-width: 27em;
  font-size: 21px;
  line-height: 1.45;
}

.story-hero-title {
  max-width: 6.4em;
}

.story-hero-actions {
  @include mixins.controls;

  margin-top: 24px;
}

@media (max-width: variables.$narrow) {
  .story-toggle {
    top: 10px;
    right: 70px;
  }

  .story-chapter {
    gap: 12px;
    padding-bottom: 26px;
  }

  .story-chapter-title {
    font-size: clamp(34px, 9.6vw, 60px);
  }

  .story-chapter-text {
    font-size: 18px;
  }

  .story-hero-actions {
    gap: 9px;
    margin-top: 16px;
  }

  .story-hero-button {
    min-height: 50px;
    padding: 0 17px;
    font-size: 16px;
  }

  .story-hero-toggle {
    width: 50px;
    height: 50px;
  }
}

@media (max-width: 380px) {
  .story-hero-actions {
    gap: 7px;
  }

  .story-hero-button {
    padding: 0 13px;
    font-size: 15px;
  }
}

.story-stage--narrow .story-veil {
  background: linear-gradient(
    0deg,
    var(--ground) var(--text-height),
    transparent calc(var(--text-height) + 110px)
  );
}

.story-stage--compact {
  .story-card {
    width: 118px;
    padding: 9px 11px;
    border-radius: 13px;
  }

  .story-card-name {
    font-size: 12px;
  }

  .story-card-value {
    font-size: 23px;
  }

  .story-card-curve {
    height: 20px;
    margin-top: 3px;
  }

  .story-card--hot .story-card-value {
    font-size: 32px;
  }

  .story-window {
    --window-bar-height: 34px;
    --window-logo-height: 16px;

    border-radius: 17px;
  }
}

// Téléphone couché : le texte à gauche, le dessin à droite
@media #{variables.$short} {
  .story-chapter {
    gap: 9px;
    padding-bottom: 20px;
  }

  .story-chapter-title,
  .story-hero-title {
    max-width: 7.6em;
    font-size: 35px;
  }

  .story-chapter-text {
    max-width: 21em;
    font-size: 15.5px;
  }

  .story-hero-actions {
    margin-top: 12px;
  }

  .story-hero-button {
    min-height: 46px;
    padding: 0 15px;
    font-size: 15px;
  }

  .story-veil--last {
    background: linear-gradient(90deg, var(--ground) 40%, transparent 80%);
  }
}
</style>
