<script setup>
import AppIcon from "@/components/Utils/AppIcon.vue";

const props = defineProps({
  icon: { type: String, required: true },
  title: { type: String, required: true },
});
</script>

<template>
  <div class="card-header">
    <app-icon :name="props.icon" class="card-icon" size="20" stroke="2" />
    <div class="card-titles">
      <h2>{{ props.title }}</h2>
      <p v-if="$slots.default"><slot /></p>
    </div>
  </div>
</template>

<style lang="sass" scoped>
.card-header
  display: flex
  gap: 12px
  min-width: 0

.card-icon
  flex-shrink: 0
  margin-top: 1px
  color: var(--mx-brand)

.card-titles
  min-width: 0

h2
  margin: 0
  font-size: 15px
  font-weight: 600
  line-height: 1.5

p
  margin: 0
  font-size: 12px
  font-weight: 400
  color: var(--mx-muted)
</style>
