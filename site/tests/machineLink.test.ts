import { describe, expect, it } from "vitest";
import { ref } from "vue";
import { PAIRING_CODE, useMachineLink } from "@/composables/useMachineLink";

describe("deux machines reliées", () => {
  it("recopie le code avant de relier", () => {
    const link = useMachineLink(ref(true));
    link.toggleLink();
    expect(link.state.value).toBe("apart");
    link.toggleLink();
    link.advance(0.5);
    expect(link.state.value).toBe("pairing");
    expect(link.typedDigits.value).toBeGreaterThan(0);
    link.advance(5);
    expect(link.typedDigits.value).toBe(PAIRING_CODE.length);
    expect(link.isLinked.value).toBe(true);
  });

  it("relie d'un coup quand la page est en pause", () => {
    const link = useMachineLink(ref(false));
    link.toggleLink();
    link.toggleLink();
    expect(link.isLinked.value).toBe(true);
  });

  it("garde les tuiles d'une machine éteinte, avec un trou dans la courbe", () => {
    const link = useMachineLink(ref(true));
    link.togglePower();
    link.advance(3);
    expect(link.isLinked.value).toBe(true);
    expect(link.gap.value).toBeGreaterThan(0);
    link.advance(1000);
    expect(link.gap.value).toBeLessThan(0.5);
    link.togglePower();
    link.advance(10);
    expect(link.gap.value).toBeCloseTo(0);
  });
});
