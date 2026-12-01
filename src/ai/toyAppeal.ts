import { AversionConsideration, PreferenceConsideration, RecentInteractionsConsideration } from "$ai/Considerations";
import type { BabyData, ToyState } from "$types";

/** How long (ms) baby ignores a toy after it was dropped */
export const DROP_COOLDOWN = 3000;
/** How far back (ms) moves and sounds still excite baby */
const RECENT_INTERACTION_WINDOW = 5000;

/** Why a toy is (or isn't) appealing to baby. Every part is 0–1. */
export type ToyAppeal = {
  /** Final appeal: average of the three parts below, or -1 while recently dropped */
  value: number
  /** How well the toy matches baby's preferences */
  likes: number
  /** 1 = not bored of this toy's attributes at all, 0 = completely bored */
  freshness: number
  /** Boost from the toy recently moving or making a sound */
  excitement: number
  /** Baby just dropped this toy and is ignoring it for a moment */
  recentlyDropped: boolean
}

export const getToyAppeal = (baby: BabyData, toy: ToyState, now: number): ToyAppeal => {
  const likes = PreferenceConsideration(baby.preferences, toy.data.attributes);
  const freshness = AversionConsideration(baby.aversions, toy.data.attributes);
  const excitement = toy.interactions ? RecentInteractionsConsideration(toy.interactions, RECENT_INTERACTION_WINDOW) : 0;

  const recentlyDropped = !!toy.interactions?.some(
    interaction => interaction.type === "drop" && now - interaction.timestamp <= DROP_COOLDOWN
  );

  return {
    value: recentlyDropped ? -1 : (likes + freshness + excitement) / 3,
    likes,
    freshness,
    excitement,
    recentlyDropped,
  };
}
