import { describe, expect, it } from "vitest";
import { hardwareReadings, matches } from "@/utils/hardwareData";
import { LOCALES } from "@/utils/locale";

describe("mur de données", () => {
  // Une clé renommée ou retirée dans l'app doit l'être ici aussi
  it.each(LOCALES)("trouve chaque nom dans les textes de l'app (%s)", locale => {
    const nameless = hardwareReadings(locale).filter(({ label }) => !label);
    expect(nameless).toEqual([]);
  });

  it("écrit les valeurs dans la langue de la page", () => {
    const cache = (locale: "en" | "fr") =>
      hardwareReadings(locale).find(({ key }) => key === "mem.cached")?.value;
    expect(cache("fr")).toBe("6,8\u00a0Go");
    expect(cache("en")).toBe("6.8\u00a0GB");
  });

  it("cherche sans tenir compte des accents ni des majuscules", () => {
    const reading = { key: "mem.free", label: "Mémoire libre", value: "" };
    expect(matches(reading, " memoire")).toBe(true);
    expect(matches(reading, "MEM.FREE")).toBe(true);
    expect(matches(reading, "swap")).toBe(false);
  });
});
