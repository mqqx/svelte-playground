import { describe, expect, it } from "vitest";

// German text uses the generic masculine (jeder, Fahrer, Nutzer), never a gender-inclusive form
const INCLUSIVE =
  /\p{L}(?::|\*|_)innen\b|\p{L}\/-?innen\b|\p{Ll}Innen\b|\b(?:jede|eine|keine|seine|ihre|diese)[:*_]r\b/u;

function inclusiveForms(text: string): string[] {
  return text
    .split("\n")
    .filter((line) => INCLUSIVE.test(line))
    .map((line) => line.trim());
}

describe("German text", () => {
  it("shouldUseTheGenericMasculine_whenTheAppSpeaksOfPeople", () => {
    const sources = import.meta.glob(
      ["./**/*.{ts,svelte,md}", "!./**/*.spec.ts"],
      {
        query: "?raw",
        import: "default",
        eager: true,
      },
    ) as Record<string, string>;
    expect(Object.keys(sources).length).toBeGreaterThan(3);
    const found = Object.entries(sources).flatMap(([file, text]) =>
      inclusiveForms(text).map((line) => `${file}: ${line}`),
    );
    expect(found).toEqual([]);
  });

  it.each([
    ["Fahrer:innen", true],
    ["Nutzer*innen", true],
    ["Benutzer_innen", true],
    ["Benutzer/-innen", true],
    ["MieterInnen", true],
    ["jede:r", true],
    ["Mieter", false],
    ["jeder Mieter", false],
    ["Linien", false],
  ])("shouldFlag_whenTheTextIs %s", (text, flagged) => {
    expect(inclusiveForms(text).length > 0).toBe(flagged);
  });
});
