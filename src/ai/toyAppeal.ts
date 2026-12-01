import { AversionConsideration, PreferenceConsideration } from "$ai/Considerations";
import { enjoymentToAppeal, getEnjoyment } from "$ai/enjoyment";
import type { BabyData, ToyState } from "$types";

/** How long (ms) baby ignores a toy after it was dropped */
export const DROP_COOLDOWN = 3000;

/** Freshness lost per second while a toy is out of the toy box */
export const FRESHNESS_DECAY = 0.03;
/** Max freshness lost per second while a toy is out of the toy box */
export const MAX_FRESHNESS_DECAY = 0.01;
/** Max freshness regained per second while a toy rests in the toy box */
export const MAX_FRESHNESS_RECOVERY = 0.05;
/** Freshness gained when the player moves the toy or plays with it (capped at max freshness) */
export const INTERACTION_BOOST = 0.15;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * Advance a toy's freshness by `seconds`. Out of the box, freshness and its cap both fade;
 * in the box the cap recovers and the toy comes back as fresh as its cap allows.
 */
export const updateFreshness = (toy: ToyState, seconds: number) => {
  if (toy.loc === "ToyBox") {
    toy.maxFreshness = clamp01(toy.maxFreshness + MAX_FRESHNESS_RECOVERY * seconds);
    toy.freshness = toy.maxFreshness;
  } else {
    toy.maxFreshness = clamp01(toy.maxFreshness - MAX_FRESHNESS_DECAY * seconds);
    toy.freshness = Math.min(toy.maxFreshness, clamp01(toy.freshness - FRESHNESS_DECAY * seconds));
  }
}

/** Boost a toy's freshness after the player moves it or plays with it */
export const boostFreshness = (toy: ToyState) => {
  toy.freshness = Math.min(toy.maxFreshness, toy.freshness + INTERACTION_BOOST);
}

/** Why a toy is (or isn't) appealing to baby. */
export type ToyAppeal = {
  /** 0–1: how much baby would enjoy the toy right now (50% = neither fun nor boring), or -1 while recently dropped */
  value: number
  /** Raw enjoyment from getEnjoyment: below 0 the toy makes baby more bored */
  enjoyment: number
  /** How well the toy matches baby's preferences */
  likes: number
  /** 1 = baby isn't tired of this toy's shapes, colours and sounds at all, 0 = completely tired of them */
  notTired: number
  /** The toy's own freshness: fades while out of the box, boosted when the player plays with it */
  freshness: number
  /** Baby just dropped this toy and is ignoring it for a moment */
  recentlyDropped: boolean
}

export const getToyAppeal = (baby: BabyData, toy: ToyState, now: number): ToyAppeal => {
  // likes / notTired / freshness are the ingredients of enjoyment, kept separately for explanations
  const likes = PreferenceConsideration(baby.preferences, toy.data.attributes);
  const notTired = AversionConsideration(baby.aversions, toy.data.attributes);
  const freshness = toy.freshness;
  const enjoyment = getEnjoyment(baby, toy);

  const recentlyDropped = !!toy.interactions?.some(
    interaction => interaction.type === "drop" && now - interaction.timestamp <= DROP_COOLDOWN
  );

  return {
    value: recentlyDropped ? -1 : enjoymentToAppeal(enjoyment),
    enjoyment,
    likes,
    notTired,
    freshness,
    recentlyDropped,
  };
}
