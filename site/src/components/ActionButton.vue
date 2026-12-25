<script setup lang="ts">
const { labels, current, href, tone } = defineProps<{
  /** Sans `current`, le premier libellé laisse place au second au survol */
  labels: string[];
  /** Le libellé affiché, pour un bouton qui change d'état */
  current?: number;
  /** Un lien s'il est donné, sinon un bouton */
  href?: string;
  tone: "bright" | "outline" | "soft" | "night" | "ink";
}>();
</script>

<template>
  <component
    :is="href ? 'a' : 'button'"
    class="action-button"
    :class="[`action-button--${tone}`, { 'action-button--hinted': current === undefined }]"
    :href="href"
    :type="href ? undefined : 'button'">
    <span class="action-button-labels">
      <span
        v-for="(label, index) in labels"
        :key="label"
        class="action-button-label"
        :class="{
          'action-button-label--above': index < (current ?? 0),
          'action-button-label--below': index > (current ?? 0),
        }"
        :aria-hidden="index !== (current ?? 0)">
        {{ label }}
      </span>
    </span>
  </component>
</template>

<style lang="scss" scoped>
@use "@/assets/variables";

.action-button {
  --radius: 15px;

  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 54px;
  padding: 0 26px;
  overflow: hidden;
  border-radius: var(--radius);
  background: var(--button);
  color: var(--button-text);
  font-size: 17px;
  font-weight: 600;
  text-decoration: none;
  transition:
    color 0.25s,
    transform 0.25s variables.$lid;

  &::before {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    background: var(--button-hover);
    clip-path: inset(50% 0 50% 0 round var(--radius));
    transition: clip-path 0.42s variables.$lid;
  }

  &:active {
    transform: scale(0.97);
  }
}

.action-button--bright {
  --button: #{variables.$bright};
  --button-text: #{variables.$deep};
  --button-hover: #fff;
  --button-hover-text: #{variables.$deep};
}

.action-button--outline {
  --button: transparent;
  --button-text: inherit;
  --button-hover: var(--text);
  --button-hover-text: var(--ground);

  box-shadow: inset 0 0 0 2px currentcolor;
}

.action-button--soft {
  --button: #{variables.$field};
  --button-text: #{variables.$ink};
  --button-hover: #{variables.$brand};
  --button-hover-text: #fff;

  min-height: 48px;
  padding: 0 20px;
  font-size: 16px;
}

.action-button--night {
  --button: #{variables.$night-field};
  --button-text: #{variables.$night-text};
  --button-hover: #{variables.$bright};
  --button-hover-text: #{variables.$deep};

  padding: 0 20px;
  font-size: 16px;
}

.action-button--ink {
  --button: #{variables.$deep};
  --button-text: #fff;
  --button-hover: #fff;
  --button-hover-text: #{variables.$deep};
}

.action-button-labels {
  display: inline-grid;
  overflow: hidden;
  line-height: 1.35;
  text-align: center;
}

.action-button-label {
  grid-area: 1 / 1;
  white-space: nowrap;
  transition:
    transform 0.42s variables.$lid,
    opacity 0.25s;
}

.action-button-label--above,
.action-button-label--below {
  opacity: 0;
}

.action-button-label--above {
  transform: translateY(-110%);
}

.action-button-label--below {
  transform: translateY(110%);
}

// Un appui sur un écran tactile laisserait le bouton allumé
@media (hover: hover) {
  .action-button:hover {
    color: var(--button-hover-text);

    &::before {
      clip-path: inset(0 round var(--radius));
    }
  }

  .action-button--hinted:hover .action-button-label {
    transform: translateY(-110%);
    opacity: 0;

    &:last-child {
      transform: none;
      opacity: 1;
    }
  }
}
</style>
