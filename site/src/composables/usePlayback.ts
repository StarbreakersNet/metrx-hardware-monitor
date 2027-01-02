import { inject, provide, ref, watch, type InjectionKey, type Ref } from "vue";
import { useReducedMotion } from "@/composables/useReducedMotion";

const PLAYBACK: InjectionKey<Ref<boolean>> = Symbol("playback");

/** Lecture ou pause, commune à toute la page : à l'arrêt d'office quand le système demande moins de mouvement. */
export function providePlayback() {
  const isReduced = useReducedMotion();
  const isPlaying = ref(true);

  watch(isReduced, () => (isPlaying.value = !isReduced.value));
  provide(PLAYBACK, isPlaying);
}

export function usePlayback() {
  return inject(PLAYBACK)!;
}
