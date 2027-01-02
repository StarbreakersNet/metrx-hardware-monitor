import { onBeforeUnmount, onMounted, watch, type Ref } from "vue";
import { usePlayback } from "@/composables/usePlayback";

const MAX_SECONDS = 0.05;

export interface Frame {
  /** Temps écoulé dans l'animation : 0 pendant la pause */
  seconds: number;
  /** Temps écoulé pour de vrai */
  realSeconds: number;
  /** Total des `seconds` */
  time: number;
}

/**
 * Appelle `draw` à chaque image tant que l'élément est à l'écran. Pendant la pause, une seule fois,
 * sauf avec `runsWhenPaused` : ce qui répond au défilement ou au pointeur continue.
 */
export function useAnimation(
  areaRef: Readonly<Ref<Element | null>>,
  draw: (frame: Frame) => void,
  { runsWhenPaused = false } = {}
) {
  const isPlaying = usePlayback();
  let observer: IntersectionObserver | undefined;
  let request = 0;
  let lastTime = 0;
  let time = 0;
  let isStale = true;

  function drawFrame(now: number) {
    const realSeconds = Math.min(MAX_SECONDS, Math.max(0, now - lastTime) / 1000);
    const seconds = isPlaying.value ? realSeconds : 0;
    lastTime = now;
    time += seconds;
    if (isPlaying.value || runsWhenPaused || isStale) {
      isStale = false;
      draw({ seconds, realSeconds, time });
    }
    request = requestAnimationFrame(drawFrame);
  }

  function handleIntersection([entry]: IntersectionObserverEntry[]) {
    cancelAnimationFrame(request);
    if (entry.isIntersecting) {
      isStale = true;
      lastTime = performance.now();
      request = requestAnimationFrame(drawFrame);
    }
  }

  onMounted(() => {
    if (areaRef.value) {
      observer = new IntersectionObserver(handleIntersection, { rootMargin: "80px" });
      observer.observe(areaRef.value);
    }
  });

  onBeforeUnmount(() => {
    observer?.disconnect();
    cancelAnimationFrame(request);
  });

  watch(isPlaying, () => (isStale = true));
}
