import { computed, ref, type Ref } from "vue";
import { usePlayback } from "@/composables/usePlayback";
import { approach, mix } from "@/utils/math";

export const PAIRING_CODE = "482913";
/** À garder identiques à celles de l'app, dans son thème clair */
export const MACHINE_COLORS = [
  "#614afc",
  "#164781",
  "#ad1ac9",
  "#7d0563",
  "#5100b7",
  "#2e7b9c",
  "#894d6a",
];

const DIGIT_SECONDS = 0.24;
const LINK_SECONDS = 0.7;
const LONGEST_GAP = 0.34;
const GAP_PER_SECOND = 1 / 26;

export function useMachineLink(isPlaying: Ref<boolean> = usePlayback()) {
  const state = ref<"apart" | "pairing" | "linked">("linked");
  const isOn = ref(true);
  const color = ref(MACHINE_COLORS[0]);
  const typedDigits = ref(PAIRING_CODE.length);
  /** La part de courbe non reçue, de 0 à 1 */
  const gap = ref(0);
  let pairingSeconds = 0;

  const isLinked = computed(() => state.value === "linked");

  function toggleLink() {
    if (state.value === "apart") {
      isOn.value = true;
      gap.value = 0;
      pairingSeconds = 0;
      state.value = isPlaying.value ? "pairing" : "linked";
    } else {
      state.value = "apart";
      typedDigits.value = 0;
    }
  }

  function togglePower() {
    isOn.value = !isOn.value;
    if (!isOn.value && state.value === "pairing") {
      state.value = "apart";
      typedDigits.value = 0;
    }
    if (!isPlaying.value) {
      gap.value = isOn.value ? 0 : LONGEST_GAP / 2;
    }
  }

  function advance(seconds: number) {
    if (state.value === "pairing") {
      pairingSeconds += seconds;
      typedDigits.value = Math.min(PAIRING_CODE.length, Math.floor(pairingSeconds / DIGIT_SECONDS));
      if (pairingSeconds > PAIRING_CODE.length * DIGIT_SECONDS + LINK_SECONDS) {
        state.value = "linked";
      }
    }
    gap.value = isOn.value
      ? mix(gap.value, 0, approach(seconds, 5))
      : Math.min(LONGEST_GAP, gap.value + seconds * GAP_PER_SECOND);
  }

  return { state, isOn, isLinked, color, typedDigits, gap, toggleLink, togglePower, advance };
}
