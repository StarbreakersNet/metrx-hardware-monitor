import { describe, expect, it } from "vitest";
import { MESSAGES } from "@/utils/locale";
import { STORY_CARDS } from "@/utils/story/cards";
import { CHAPTERS, LAST_CHAPTER } from "@/utils/story/chapters";
import { EVENING, readEvening } from "@/utils/story/evening";

describe("histoire", () => {
  it("a un texte par chapitre, en plus de l'accueil", () => {
    expect(MESSAGES.en.chapters).toHaveLength(LAST_CHAPTER);
    expect(MESSAGES.fr.chapters).toHaveLength(LAST_CHAPTER);
  });

  it("a une valeur par chapitre pour chaque mesure", () => {
    const lengths = Object.values(EVENING).map(({ values }) => values.length);
    expect(new Set(lengths)).toEqual(new Set([CHAPTERS.length]));
  });

  it("range chaque carte à une place différente de la fenêtre", () => {
    const places = STORY_CARDS.map(({ place }) => place).sort();
    expect(places).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it("garde les mesures dans leurs bornes, ventilateur arrêté compris", () => {
    for (const { key } of STORY_CARDS) {
      for (let step = 0; step <= 70; step += 1) {
        const value = readEvening(key, step / 10, step * 3);
        expect(value).toBeGreaterThanOrEqual(0);
        expect(value).toBeLessThanOrEqual(EVENING[key].max);
      }
    }
    expect(readEvening("gpuFan", 0.5, 12)).toBe(0);
  });
});
