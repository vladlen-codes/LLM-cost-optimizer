import { describe, expect, it } from "vitest";
import { TASK_TYPES } from "@/domain/workload";
import { MODELS } from "./models";
import { TIER_TABLES } from "./tiers";

describe("tier tables", () => {
  it.each(TASK_TYPES)("%s: every catalogue model appears exactly once", (task) => {
    const placed = Object.values(TIER_TABLES[task]).flat();
    expect([...placed].sort()).toEqual(MODELS.map((m) => m.id).sort());
  });
});
