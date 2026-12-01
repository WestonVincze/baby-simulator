import { describe, expect, test } from "vitest";
import type { ToyAttributes } from "$types";
import { enjoymentToAppeal, getEnjoyment, MAX_PREFERENCE_BOOST } from "./enjoyment";

const toy = (attributes: ToyAttributes, freshness = 1) => ({ data: { name: "ball" as const, attributes }, freshness });
const baby = (aversions: ToyAttributes = {}, preferences: ToyAttributes = {}) => ({ aversions, preferences });

describe("getEnjoyment", () => {
  test("a fresh toy baby isn't tired of is fully fun; one baby is sick of is fully boring", () => {
    const ball = toy({ circle: { value: 1, category: "Shape" } });
    expect(getEnjoyment(baby(), ball)).toBeCloseTo(1, 1);
    expect(getEnjoyment(baby({ circle: { value: 1, category: "Shape" } }), ball)).toBeCloseTo(-1, 1);
    expect(getEnjoyment(baby({ circle: { value: 0.5, category: "Shape" } }), ball)).toBeCloseTo(0, 2);
  });

  test("attributes count by value, so a faint trace can't keep a boring toy fun", () => {
    const mostlyRed = toy({
      red: { value: 0.9, category: "Color" },
      blue: { value: 0.1, category: "Color" },
    });
    // tired of the main colour, not of the trace
    const enjoyment = getEnjoyment(baby({ red: { value: 1, category: "Color" } }), mostlyRed);
    expect(enjoyment).toBeLessThan(-0.7);
  });

  test("liked attributes are more fun, and any preference helps", () => {
    const ball = toy({ circle: { value: 1, category: "Shape" } });
    const plain = getEnjoyment(baby(), ball);
    for (const preference of [0.1, 0.5, 1]) {
      const liked = getEnjoyment(baby({}, { circle: { value: preference, category: "Shape" } }), ball);
      expect(liked).toBeGreaterThan(plain);
    }
    expect(getEnjoyment(baby({}, { circle: { value: 1, category: "Shape" } }), ball)).toBeCloseTo(MAX_PREFERENCE_BOOST, 1);
  });

  test("freshness scales the fun, but doesn't soften boredom", () => {
    const attributes: ToyAttributes = { circle: { value: 1, category: "Shape" } };
    expect(getEnjoyment(baby(), toy(attributes, 0.5))).toBeCloseTo(0.5, 1);
    expect(getEnjoyment(baby(), toy(attributes, 0))).toBe(0);
    const sickOf = baby({ circle: { value: 1, category: "Shape" } });
    expect(getEnjoyment(sickOf, toy(attributes, 0))).toBeCloseTo(-1, 1);
  });
});

test("enjoymentToAppeal puts neutral at 50%", () => {
  expect(enjoymentToAppeal(0)).toBe(0.5);
  expect(enjoymentToAppeal(-1)).toBe(0);
  expect(enjoymentToAppeal(1)).toBe(1);
  expect(enjoymentToAppeal(2)).toBe(1);
});
