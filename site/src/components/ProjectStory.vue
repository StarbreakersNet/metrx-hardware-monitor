<script setup lang="ts">
import ChapterDrawing from "@/components/ChapterDrawing.vue";
import ChipEye from "@/components/ChipEye.vue";
import MilestoneDrawing from "@/components/MilestoneDrawing.vue";
import TextLink from "@/components/TextLink.vue";
import { useSite } from "@/composables/useSite";
import { SYSTEMINFORMATION_URL } from "@/utils/links";

const LIBRARY = "systeminformation";

const { text } = useSite();
const { title, lead, need, chapters, closing, author, steps } = text.story;
</script>

<template>
  <section id="story" class="project-story">
    <div class="project-story-page">
      <h2>{{ title }}</h2>
      <div class="project-story-thread">
        <div class="project-story-opening">
          <chip-eye class="project-story-chip" :gaze="[0.9, 0.2]" :lid="0.5" />
          <p class="project-story-lead">{{ lead }}</p>
          <p class="project-story-need">{{ need }}</p>
        </div>
        <div
          v-for="(chapter, index) in chapters"
          :key="chapter.title"
          class="project-story-chapter">
          <div class="project-story-picture">
            <chapter-drawing :chapter="index" />
          </div>
          <div>
            <h3>{{ chapter.title }}</h3>
            <p>
              <template v-for="part in chapter.text.split(/(\{library\})/)" :key="part">
                <text-link v-if="part === '{library}'" :href="SYSTEMINFORMATION_URL">
                  <span v-text="LIBRARY"></span>
                </text-link>
                <span v-else v-text="part"></span>
              </template>
            </p>
          </div>
        </div>
        <p class="project-story-closing">
          {{ closing }}
          <span class="project-story-author">{{ author }}</span>
        </p>
      </div>
      <ol class="project-story-steps">
        <li v-for="(step, index) in steps" :key="step.date" class="project-story-step">
          <milestone-drawing class="project-story-drawing" :step="index" />
          <strong class="project-story-date">{{ step.date }}</strong>
          <span class="project-story-event">{{ step.text }}</span>
        </li>
      </ol>
    </div>
  </section>
</template>

<style lang="scss" scoped>
@use "@/assets/mixins";
@use "@/assets/variables";

$small-drawing: 84px;

.project-story {
  @include mixins.section;

  background: #fff;

  h2 {
    font-size: max(clamp(38px, 5.4vw, 84px), min(4.4vw, 112px));
  }

  p {
    font-size: clamp(20px, 1.25vw, 30px);

    @media (max-width: variables.$narrow) {
      font-size: 18px;
    }
  }
}

.project-story-page {
  --trace: clamp(8px, 0.5vw, 12px);
  --drawing: clamp(112px, 8vw, 190px);

  width: min(100% - 2 * variables.$gutter, max(variables.$page-width, 88vw), 2200px);
  margin-inline: auto;
}

.project-story-thread {
  --chip: clamp(88px, 5.6vw, 144px);
  --indent: clamp(148px, 10.4vw, 260px);
  --pad: clamp(28px, 1.75vw, 44px);

  position: relative;
  display: grid;
  gap: clamp(44px, 7vh, 72px);
  margin-top: 52px;
  padding: 0 0 clamp(56px, 9vh, 88px) var(--indent);

  &::before,
  &::after {
    content: "";
    position: absolute;
    top: calc(var(--chip) - 6px);
    bottom: 0;
    left: calc((var(--chip) - var(--trace)) / 2);
    width: var(--trace);
    background: variables.$line;
  }

  &::after {
    background: variables.$bright;
    transform-origin: top;
  }
}

@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .project-story-thread::after {
      animation: project-story-thread linear both;
      animation-timeline: view(block 65% 35%);
    }

    .project-story-picture::before {
      animation: project-story-branch linear both;
      animation-timeline: view(block 65% 35%);
      animation-range: cover 0% cover calc(100% + 90px);
    }
  }
}

@keyframes project-story-thread {
  from {
    transform: scaleY(0);
  }
}

@keyframes project-story-branch {
  from {
    transform: scaleX(0);
  }
}

.project-story-chip {
  position: absolute;
  top: 0;
  left: 0;
  width: var(--chip);
  color: variables.$brand;
}

.project-story .project-story-lead {
  max-width: 20em;
  color: variables.$brand;
  font: 700 clamp(26px, 3.4vw, 80px) / 1.12 variables.$title-font;
  letter-spacing: -0.03em;
}

.project-story .project-story-need {
  max-width: 36em;
  margin-top: 24px;
}

.project-story-chapter {
  @include mixins.columns(5fr, 6fr);

  gap: 22px clamp(28px, 5vw, 128px);
  align-items: center;

  h3 {
    margin-bottom: 12px;
    font-size: clamp(26px, 2.5vw, 60px);
  }
}

.project-story-picture {
  position: relative;

  &::before,
  &::after {
    content: "";
    position: absolute;
    z-index: 1;
    top: 50%;
    translate: 0 -50%;
  }

  &::before {
    right: 100%;
    width: calc(var(--indent) - var(--chip) / 2);
    height: var(--trace);
    background: variables.$bright;
    transform-origin: left;
  }

  &::after {
    left: calc(var(--chip) / 2 - var(--indent) - var(--pad) / 2);
    width: var(--pad);
    height: var(--pad);
    border: calc(var(--pad) / 4) solid variables.$brand;
    border-radius: 32%;
    background: #fff;
  }
}

.project-story .project-story-closing {
  font: 700 clamp(24px, 2.5vw, 60px) / 1.2 variables.$title-font;
  letter-spacing: -0.02em;
}

.project-story-author {
  display: block;
  margin-top: 12px;
  font: 600 clamp(17px, 1.05vw, 24px) / 1.5 variables.$text-font;
  letter-spacing: 0;
}

.project-story-steps {
  display: grid;
  grid-template-columns: repeat(5, minmax(0, 1fr));
  gap: 0 clamp(20px, 2.6vw, 66px);
}

.project-story-step {
  position: relative;
  display: grid;
  gap: 6px;
  align-content: start;

  &:not(:last-child)::before {
    content: "";
    position: absolute;
    top: calc(var(--drawing) * 5 / 14);
    right: calc(-1 * clamp(20px, 2.6vw, 66px));
    left: var(--drawing);
    height: var(--trace);
    translate: 0 -50%;
    background: variables.$bright;
  }
}

.project-story-drawing {
  width: var(--drawing);
  margin-bottom: 14px;
}

.project-story-date {
  font: 700 clamp(21px, 1.4vw, 34px) / 1.2 variables.$title-font;
  letter-spacing: -0.02em;
}

.project-story-event {
  font-size: clamp(17px, 1.05vw, 25px);
  line-height: 1.5;
}

@media (max-width: variables.$narrow) {
  .project-story-page {
    --trace: 6px;
  }

  .project-story-thread {
    --chip: 44px;
    --indent: 64px;
    --pad: 22px;

    margin-top: 32px;
  }

  .project-story-steps {
    grid-template-columns: minmax(0, 1fr);
  }

  .project-story-step {
    grid-template-columns: $small-drawing 1fr;
    gap: 4px 18px;

    &:not(:last-child) {
      padding-bottom: 36px;

      &::before {
        top: 59px;
        right: auto;
        bottom: 0;
        left: 19px;
        width: 6px;
        height: auto;
        translate: none;
      }
    }
  }

  .project-story-drawing {
    grid-row: 1 / 3;
    width: $small-drawing;
    margin-bottom: 0;
  }

  .project-story-date {
    align-self: end;
  }

  .project-story-event {
    font-size: 16px;
  }
}
</style>
