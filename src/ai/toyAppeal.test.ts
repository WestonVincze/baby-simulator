import { describe, expect, test } from "vitest";
import type { ToyState } from "$types";
import {
  boostFreshness,
  FRESHNESS_DECAY,
  INTERACTION_BOOST,
  MAX_FRESHNESS_DECAY,
  MAX_FRESHNESS_RECOVERY,
  updateFreshness,
} from "./toyAppeal";

const makeToy = (overrides: Partial<ToyState> = {}): ToyState => ({
  id: "1",
  loc: "PlayMat",
  position: { x: 0, y: 0 },
  data: { name: "ball", attributes: {} },
  freshness: 1,
  maxFreshness: 1,
  ...overrides,
});

describe("freshness", () => {
  test("fades, and its cap shrinks, while out of the toy box", () => {
    for (const loc of ["PlayMat", "Baby"] as const) {
      const toy = makeToy({ loc });
      updateFreshness(toy, 1);
      expect(toy.freshness).toBeCloseTo(1 - FRESHNESS_DECAY);
      expect(toy.maxFreshness).toBeCloseTo(1 - MAX_FRESHNESS_DECAY);
    }
  });

  test("never goes above its cap or below 0", () => {
    const toy = makeToy({ freshness: 0.5, maxFreshness: 0.4 });
    updateFreshness(toy, 0);
    expect(toy.freshness).toBe(0.4);

    updateFreshness(toy, 1000);
    expect(toy.freshness).toBe(0);
    expect(toy.maxFreshness).toBe(0);
  });

  test("cap recovers in the toy box and the toy comes back as fresh as its cap", () => {
    const toy = makeToy({ loc: "ToyBox", freshness: 0.1, maxFreshness: 0.5 });
    updateFreshness(toy, 2);
    expect(toy.maxFreshness).toBeCloseTo(0.5 + MAX_FRESHNESS_RECOVERY * 2);
    expect(toy.freshness).toBe(toy.maxFreshness);
  });

  test("player interaction boosts freshness, capped at max freshness", () => {
    const toy = makeToy({ freshness: 0.3, maxFreshness: 0.8 });
    boostFreshness(toy);
    expect(toy.freshness).toBeCloseTo(0.3 + INTERACTION_BOOST);

    toy.freshness = 0.75;
    boostFreshness(toy);
    expect(toy.freshness).toBe(0.8);
  });
});
