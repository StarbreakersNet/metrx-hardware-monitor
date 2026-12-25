import { describe, expect, it } from "vitest";
import en from "@/locales/en.json";
import fr from "@/locales/fr.json";
import { localeOfPath, MESSAGES, pathOf } from "@/utils/locale";

function textsOf(value: unknown, path = ""): [string, string][] {
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([key, child]) =>
      textsOf(child, path ? `${path}.${key}` : key)
    );
  }
  return [[path, String(value)]];
}

function placeholdersOf(texts: [string, string][]) {
  return texts.map(([path, text]) => [path, text.match(/\{\w+\}/g)]);
}

describe("traductions", () => {
  it("ont les mêmes clés et les mêmes variables en français et en anglais", () => {
    expect(placeholdersOf(textsOf(fr))).toEqual(placeholdersOf(textsOf(en)));
  });

  it("reçoivent leurs espaces insécables, sans perdre un tableau", () => {
    expect(MESSAGES.fr.chapters[4].title).toBe("83\u00a0°C. Voilà pourquoi.");
    expect(MESSAGES.fr.faq.items[0].question).toContain("«\u00a0Non disponible\u00a0»\u00a0?");
    expect(MESSAGES.fr.chapters).toHaveLength(7);
  });
});

describe("adresses", () => {
  it("servent l'anglais à la racine et le français dans son dossier", () => {
    expect([pathOf("en"), pathOf("fr")]).toEqual(["", "fr/"]);
    expect(localeOfPath("/metrx-hardware-monitor/")).toBe("en");
    expect(localeOfPath("/metrx-hardware-monitor/fr/")).toBe("fr");
  });
});
