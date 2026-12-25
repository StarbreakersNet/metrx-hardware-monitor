<script setup lang="ts">
const { href } = defineProps<{ href: string }>();
</script>

<template>
  <a class="text-link" :href="href"><slot /></a>
</template>

<style lang="scss" scoped>
@use "@/assets/variables";

.text-link {
  margin: 0 -3px;
  padding: 1px 3px;
  border-radius: 5px;
  background: linear-gradient(currentcolor, currentcolor) 50% 100% / 100% 2px no-repeat;
  color: var(--link, #{variables.$brand});
  font-weight: 600;
  text-decoration: none;
  transition:
    background-size 0.3s variables.$lid,
    color 0.25s;

  @media (hover: hover) {
    &:hover {
      background-image: linear-gradient(var(--link-hover, #9fe9e6), var(--link-hover, #9fe9e6));
      background-size: 100% 100%;
      color: variables.$deep;
    }
  }
}
</style>
