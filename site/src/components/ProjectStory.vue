<script setup lang="ts">
import MilestoneDrawing from "@/components/MilestoneDrawing.vue";
import { useSite } from "@/composables/useSite";

const { text } = useSite();
const { title, paragraphs, author, steps } = text.story;
</script>

<template>
  <section id="story" class="project-story">
    <div class="project-story-page">
      <h2>{{ title }}</h2>
      <div v-if="paragraphs.length" class="project-story-text">
        <p v-for="paragraph in paragraphs" :key="paragraph" class="project-story-paragraph">
          {{ paragraph }}
        </p>
        <p class="project-story-author">{{ author }}</p>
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

$drawing: 112px;
$small-drawing: 84px;

.project-story {
  @include mixins.section;

  background: #fff;
}

.project-story-page {
  @include mixins.page;
}

.project-story-text {
  margin-top: 40px;
  columns: 2;
  column-gap: clamp(30px, 6vw, 96px);
}

.project-story-paragraph {
  margin-bottom: 16px;
  break-inside: avoid;
}

.project-story-author {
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
  .project-story-text {
    columns: 1;
  }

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
