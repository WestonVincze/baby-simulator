import { calculateNBA, convertNBAtoUtility } from "$helpers";
import type { ToyAttribute, ToyAttributes } from "$types";

/**
 * How little baby is tired of a toy's attributes. Each attribute counts in
 * proportion to its value, so a faint trace of a colour barely matters.
 * @param aversions Baby's current ToyAttribute aversions
 * @param attributes ToyAttributes for the Toy being considered
 * @returns range of 0 to 1 where 0 = GREATEST aversion and 1 = LEAST aversion
 */
export const AversionConsideration = (
  aversions: ToyAttributes,
  attributes: ToyAttributes
) => {
  let weightedScore = 0;
  let totalWeight = 0;

  for (const [key, attribute] of Object.entries(attributes)) {
    if (!attribute || attribute.value <= 0) continue;

    const aversion = aversions[key as ToyAttribute]?.value ?? 0;
    weightedScore += attribute.value * convertNBAtoUtility(calculateNBA(aversion, attribute.value));
    totalWeight += attribute.value;
  }

  return totalWeight > 0 ? weightedScore / totalWeight : 1;
}
