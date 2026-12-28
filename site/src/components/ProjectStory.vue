<script setup lang="ts">
import MilestoneDrawing from "@/components/MilestoneDrawing.vue";
import { useSite } from "@/composables/useSite";

const { text } = useSite();
const { title, lead, need, chapters, closing, author, steps } = text.story;
</script>

<template>
  <section id="story" class="project-story">
    <div class="project-story-page">
      <h2>{{ title }}</h2>
      <div class="project-story-opening">
        <p class="project-story-lead">{{ lead }}</p>
        <p class="project-story-need">{{ need }}</p>
      </div>
      <div class="project-story-chapters">
        <div v-for="chapter in chapters" :key="chapter.title" class="project-story-chapter">
          <h3>{{ chapter.title }}</h3>
          <p>{{ chapter.text }}</p>
        </div>
      </div>
      <p class="project-story-closing">
        {{ closing }}
        <span class="project-story-author">{{ author }}</span>
      </p>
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

$drawing: 112px;
$small-drawing: 84px;

.project-story {
  @include mixins.section;

  background: #fff;
}

.project-story-page {
  @include mixins.page;
}

.project-story-opening {
  display: grid;
  gap: 20px;
  margin-top: 40px;
}

.project-story .project-story-lead {
  max-width: 26em;
  color: variables.$brand;
  font: 700 clamp(24px, 2.7vw, 38px) / 1.2 variables.$title-font;
  letter-spacing: -0.02em;
}

.project-story .project-story-need {
  max-width: 40em;
}

.project-story-chapters {
  margin-top: clamp(40px, 7vh, 64px);
  border-bottom: 1px solid variables.$line;
}

.project-story-chapter {
  @include mixins.columns(4fr, 8fr);

  gap: 10px clamp(28px, 6vw, 96px);
  align-items: baseline;
  padding-block: 26px;
  border-top: 1px solid variables.$line;
}

.project-story-closing {
  margin-top: 32px;
}

.project-story-author {
  display: block;
  margin-top: 4px;
  font-size: 17px;
  font-weight: 600;
}

.project-story-steps {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 0 clamp(20px, 2.6vw, 40px);
  margin-top: 56px;
}

.project-story-step {
  position: relative;
  display: grid;
  gap: 6px;
  align-content: start;

  &:not(:last-child)::before {
    content: "";
    position: absolute;
    top: 40px;
    right: calc(-1 * clamp(20px, 2.6vw, 40px) + 8px);
    left: calc(#{$drawing} + 8px);
    height: 3px;
    border-radius: 3px;
    background: variables.$line;
  }
}

.project-story-drawing {
  width: $drawing;
  margin-bottom: 14px;
}

.project-story-date {
  font: 700 21px/1.2 variables.$title-font;
  letter-spacing: -0.02em;
}

.project-story-event {
  font-size: 17px;
  line-height: 1.5;
}

@media (max-width: variables.$narrow) {
  .project-story-steps {
    grid-template-columns: minmax(0, 1fr);
    margin-top: 40px;
  }

  .project-story-step {
    grid-template-columns: $small-drawing 1fr;
    gap: 4px 18px;

    &:not(:last-child) {
      padding-bottom: 36px;

      &::before {
        top: 70px;
        right: auto;
        bottom: 6px;
        left: 41px;
        width: 3px;
        height: auto;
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
