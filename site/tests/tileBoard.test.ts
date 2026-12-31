import { describe, expect, it } from "vitest";
import { useTileBoard } from "@/composables/useTileBoard";
import { spansOf, TRACKS } from "@/utils/dashboard/layout";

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

  it("ne laisse jamais de case vide", () => {
    expect(spansOf([2, 1, 1, 1, 1], 3)).toEqual([8, 4, 4, 4, 4]);
    expect(spansOf([1, 1, 1, 1], 3)).toEqual([4, 4, 4, TRACKS]);
    expect(spansOf([1, 2, 1], 2)).toEqual([TRACKS, TRACKS, TRACKS]);
  });

  it("ajoute une colonne quand tout doit tenir dans la fenêtre", () => {
    const { isFitted, shownColumns, toggleTile, toggleWidth } = useTileBoard();
    toggleTile("gpuPower");
    toggleTile("gpuClock");
    toggleWidth("gpuTemperature");
    toggleWidth("memory");
    expect(shownColumns.value).toBe(3);
    isFitted.value = true;
    expect(shownColumns.value).toBe(4);
  });

  it("revient à son état de départ quand la démonstration a fait un tour", () => {
    const { shown, isDark, isMerged, isFitted, wide, showcase } = useTileBoard();
    const before = [...shown.value].sort();
    showcase.forEach(step => step());
    expect([...shown.value].sort()).toEqual(before);
    expect([isDark.value, isMerged.value, isFitted.value]).toEqual([false, false, false]);
    expect(wide.size).toBe(0);
  });
});
