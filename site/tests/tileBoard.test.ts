import { describe, expect, it } from "vitest";
import { useTileBoard } from "@/composables/useTileBoard";

describe("tableau de bord", () => {
  it("déplace une tuile à la place d'une autre", () => {
    const { shown, moveTo } = useTileBoard();
    moveTo("cpuTemperature", 2);
    expect(shown.value.slice(0, 3)).toEqual(["gpuTemperature", "memory", "cpuTemperature"]);
    moveTo("cpuTemperature", 0);
    expect(shown.value[0]).toBe("cpuTemperature");
  });

  it("fusionne les mémoires, et les sépare si on demande la mémoire vidéo", () => {
    const { shown, isMerged, setMerged, toggleTile } = useTileBoard();
    toggleTile("videoMemory");
    setMerged(true);
    expect(shown.value).toContain("memory");
    expect(shown.value).not.toContain("videoMemory");
    toggleTile("videoMemory");
    expect(isMerged.value).toBe(false);
  });

  it("revient à son état de départ quand la démonstration a fait un tour", () => {
    const { shown, isDark, isMerged, showcase } = useTileBoard();
    const before = [...shown.value].sort();
    showcase.forEach(step => step());
    expect([...shown.value].sort()).toEqual(before);
    expect([isDark.value, isMerged.value]).toEqual([false, false]);
  });
});
