import { afterEach, describe, expect, it, vi } from "vitest";
import { openPreferredPage } from "@/utils/language";

interface Visit {
  languages: string[];
  picked?: string;
  referrer?: string;
  isStorageBlocked?: boolean;
}

function visit({ languages, picked, referrer = "", isStorageBlocked = false }: Visit) {
  const replace = vi.fn();
  vi.stubGlobal("navigator", { languages });
  vi.stubGlobal("document", { referrer, documentElement: { style: {} } });
  vi.stubGlobal("location", {
    origin: "https://site.test",
    search: "?from=mail",
    hash: "#download",
    replace,
  });
  vi.stubGlobal("localStorage", {
    getItem() {
      if (isStorageBlocked) {
        throw new Error("bloqué");
      }
      return picked ?? null;
    },
  });
  openPreferredPage("language", "/", ["en", "fr"]);
  return replace.mock.calls[0]?.[0];
}

afterEach(() => vi.unstubAllGlobals());

describe("langue de la page principale", () => {
  const FRENCH = "/fr/?from=mail#download";

  it("suit la première langue connue du navigateur", () => {
    expect(visit({ languages: ["fr-CA", "en"] })).toBe(FRENCH);
    expect(visit({ languages: ["de", "fr"] })).toBe(FRENCH);
    expect(visit({ languages: ["en-GB", "fr"] })).toBeUndefined();
    expect(visit({ languages: ["de"] })).toBeUndefined();
  });

  it("fait passer d'abord la langue choisie", () => {
    expect(visit({ languages: ["fr"], picked: "en" })).toBeUndefined();
    expect(visit({ languages: ["en"], picked: "fr" })).toBe(FRENCH);
    expect(visit({ languages: ["fr"], picked: "inconnue" })).toBe(FRENCH);
  });

  it("laisse quitter la page française quand le stockage est bloqué", () => {
    const blocked = { languages: ["fr"], isStorageBlocked: true };
    expect(visit(blocked)).toBe(FRENCH);
    expect(visit({ ...blocked, referrer: "https://site.test/fr/" })).toBeUndefined();
    expect(visit({ ...blocked, referrer: "https://ailleurs.test/fr/" })).toBe(FRENCH);
  });
});
