import type { ToyAttribute, ToyAttributes } from "$types";

/**
 * How well a toy matches baby's preferences. Each attribute counts in
 * proportion to its value, so a toy that is mostly a liked colour scores high.
 * @param preferences Baby's current ToyAttribute preferences
 * @param attributes ToyAttributes for the Toy being considered
 * @returns range of 0 to 1 where 0 is least preferred and 1 is most preferred
 */
export const PreferenceConsideration = (
  preferences: ToyAttributes,
  attributes: ToyAttributes
) => {
  let weightedScore = 0;
  let totalWeight = 0;

  for (const [key, attribute] of Object.entries(attributes)) {
    if (!attribute || attribute.value <= 0) continue;

    weightedScore += attribute.value * (preferences[key as ToyAttribute]?.value ?? 0);
    totalWeight += attribute.value;
  }

  return totalWeight > 0 ? weightedScore / totalWeight : 0;
}
