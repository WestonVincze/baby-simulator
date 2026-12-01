import { calculateNBA } from "$helpers";
import type { BabyData, ToyAttribute, ToyState } from "$types";

/** How much more a liked attribute entertains, at preference 1 (×1 at preference 0) */
export const MAX_PREFERENCE_BOOST = 2;

/**
 * How much baby enjoys a toy right now. Shared by the boredom update and the AI,
 * so baby wants a toy exactly as much as it would enjoy playing with it.
 *
 * - Each attribute is fun while baby isn't tired of it (+1) and boring once baby is (-1),
 *   using the Net Boredom Adjustment curve on baby's aversion to it.
 * - Liked attributes are more fun: up to ×MAX_PREFERENCE_BOOST.
 * - Attributes count in proportion to their value, so a faint trace of a colour barely matters.
 * - The fun part is scaled by the toy's freshness: a stale toy entertains less.
 *
 * @returns roughly -1 (boring) to MAX_PREFERENCE_BOOST (very fun); 0 = neither
 */
export const getEnjoyment = (baby: Pick<BabyData, "aversions" | "preferences">, toy: Pick<ToyState, "data" | "freshness">) => {
  let weighted = 0;
  let totalWeight = 0;

  for (const [key, attribute] of Object.entries(toy.data.attributes)) {
    if (!attribute || attribute.value <= 0) continue;
    const name = key as ToyAttribute;

    let enjoyment = -calculateNBA(baby.aversions[name]?.value ?? 0, attribute.value);
    const preference = baby.preferences[name]?.value ?? 0;
    if (enjoyment > 0) enjoyment *= 1 + (MAX_PREFERENCE_BOOST - 1) * preference;

    weighted += attribute.value * enjoyment;
    totalWeight += attribute.value;
  }

  const enjoyment = totalWeight > 0 ? weighted / totalWeight : 0;
  return enjoyment > 0 ? enjoyment * toy.freshness : enjoyment;
}

/** Maps enjoyment onto 0–1 appeal: 50% = neither fun nor boring, 100% = as fun as a toy gets without a preference boost */
export const enjoymentToAppeal = (enjoyment: number) => Math.min(1, Math.max(0, (enjoyment + 1) / 2));
