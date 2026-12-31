import { onMounted, onUnmounted, ref } from "vue";

export function useReducedMotion() {
  const isReduced = ref(false);
  let query: MediaQueryList | undefined;

  function refresh() {
    isReduced.value = query?.matches ?? false;
  }

  onMounted(() => {
    query = matchMedia("(prefers-reduced-motion: reduce)");
    query.addEventListener("change", refresh);
    refresh();
  });

  onUnmounted(() => query?.removeEventListener("change", refresh));

  return isReduced;
}
