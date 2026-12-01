import { expect, test } from "vitest";
import { PreferenceConsideration } from "./PreferenceConsideration";

test("no preferences or no attributes score 0", () => {
  expect(PreferenceConsideration({}, { circle: { value: 1, category: "Shape" } })).toBe(0);
  expect(PreferenceConsideration({ circle: { value: 1, category: "Shape" } }, {})).toBe(0);
});

test("attributes count in proportion to their value", () => {
  const preferences = { red: { value: 1, category: "Color" as const } };
  // mostly red
  expect(PreferenceConsideration(preferences, {
    red: { value: 0.9, category: "Color" },
    blue: { value: 0.1, category: "Color" },
  })).toBeCloseTo(0.9);
  // a trace of red
  expect(PreferenceConsideration(preferences, {
    red: { value: 0.1, category: "Color" },
    blue: { value: 0.9, category: "Color" },
  })).toBeCloseTo(0.1);
});
