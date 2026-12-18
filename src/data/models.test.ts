import { describe, expect, it } from "vitest";
import { ModelSchema, PROVIDERS, SIZE_CLASSES } from "@/domain/model";
import { KNOWN_GAPS, MODELS } from "./models";

describe("model catalogue", () => {
  it.each(MODELS.map((m) => [m.id, m] as const))("%s matches ModelSchema", (_, model) => {
    expect(() => ModelSchema.parse(model)).not.toThrow();
  });

  it("has unique model ids", () => {
    const ids = MODELS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("covers flagship, mid and small models for every provider, except documented gaps", () => {
    for (const provider of PROVIDERS) {
      for (const size of SIZE_CLASSES) {
        const present = MODELS.some((m) => m.provider === provider && m.sizeClass === size);
        const documentedGap = KNOWN_GAPS[provider]?.[size] !== undefined;
        expect(present || documentedGap, `${provider} is missing a ${size} model`).toBe(true);
      }
    }
  });

  it.each(MODELS.filter((m) => m.cache).map((m) => [m.id, m] as const))(
    "%s: cache reads are cheaper than input and writes cost at least input",
    (_, model) => {
      expect(model.cache!.readPerM).toBeLessThan(model.inputPerM);
      expect(model.cache!.writePerM).toBeGreaterThanOrEqual(model.inputPerM);
    },
  );
});
