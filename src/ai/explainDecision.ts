import type { CandidateResult, Decision } from "utilitai";
import type { Context } from "$ai/Reasoner";
import { APPROACH_INERTIA, APPROACH_WEIGHT, NEUTRAL_APPEAL, PLAY_WEIGHT } from "$ai/Reasoner";
import { DROP_COOLDOWN, type ToyAppeal } from "$ai/toyAppeal";
import type { ToyName, ToyState } from "$types";

const TOY_LABELS: Record<ToyName, string> = {
  abcBlocks: "ABC blocks",
  abacus: "abacus",
  ball: "ball",
  castle: "castle",
  ducky: "ducky",
  pyramidStack: "pyramid stack",
  rattle: "rattle",
  teddy: "teddy",
  train: "train",
};

export const toyLabel = (toy: Pick<ToyState, "data"> | undefined) => toy ? TOY_LABELS[toy.data.name] ?? toy.data.name : "toy";

export const percent = (value: number) => `${Math.round(Math.max(0, value) * 100)}%`;

export type OptionSummary = {
  label: string
  /** What went into the score, e.g. "appeal 40% × closeness 70%" */
  detail?: string
  score: number
  chosen: boolean
  /** Only picked when nothing else scores above 0 */
  fallback?: boolean
}

export type ToySummary = {
  id: string
  name: ToyName
  label: string
  appeal: ToyAppeal
  maxFreshness: number
  held: boolean
}

export type DecisionExplanation = {
  headline: string
  reason: string
  options: OptionSummary[]
  toys: ToySummary[]
}

const considerationScore = (result: CandidateResult | undefined, name: string) =>
  result?.considerations.find(c => c.name === name)?.score ?? 0;
/** The value before any curve: for "appeal" that's the toy's 0–1 appeal */
const considerationRaw = (result: CandidateResult | undefined, name: string) =>
  result?.considerations.find(c => c.name === name)?.raw ?? 0;

/**
 * Turns the reasoner's raw scores into plain-language text: what baby is doing,
 * why, which options it weighed up, and what makes each toy appealing.
 */
export const explainDecision = (
  decision: Decision,
  results: CandidateResult[],
  context: Context,
): DecisionExplanation => {
  const { baby } = context;
  const toyById = (id: unknown) => context.toys.find(t => t.id === id);
  const held = baby.currentToy ? toyById(baby.currentToy.id) ?? baby.currentToy : undefined;
  const heldName = toyLabel(held);
  const heldAppeal = held ? context.toyValue[held.id] ?? 0 : 0;
  const isChosen = (result: CandidateResult) => result.appraisalId === decision.appraisalId && result.target === decision.target;
  const chosenResult = results.find(isChosen);

  // --- options: one line per thing baby could do
  const options: OptionSummary[] = [];
  for (const result of results) {
    const chosen = isChosen(result);
    switch (result.appraisalId) {
      case "approach": {
        if (result.score <= 0) break;
        options.push({
          label: `Crawl toward the ${toyLabel(toyById(result.target))}`,
          detail: `appeal ${percent(considerationRaw(result, "appeal"))} · closeness ${percent(considerationScore(result, "closeness"))}`
            + (result.inertia > 1 ? " · already heading there" : ""),
          score: result.score,
          chosen,
        });
        break;
      }
      case "pickupToy":
        if (result.score <= 0) break;
        options.push({
          label: `Pick up the ${toyLabel(toyById(result.target))}`,
          detail: `appeal ${percent(considerationRaw(result, "appeal"))} · within reach`,
          score: result.score,
          chosen,
        });
        break;
      case "play":
        if (!held) break;
        options.push({ label: `Keep playing with the ${heldName}`, detail: `appeal ${percent(heldAppeal)} × ${PLAY_WEIGHT} bonus`, score: result.score, chosen });
        break;
      case "dropToy":
        if (!held) break;
        options.push({ label: `Drop the ${heldName}`, detail: `wins once appeal falls below ${percent(NEUTRAL_APPEAL)}`, score: result.score, chosen });
        break;
      case "idle":
        options.push({ label: "Sit and wait", score: 0, chosen, fallback: true });
        break;
    }
  }
  options.sort((a, b) => Number(!!a.fallback) - Number(!!b.fallback) || b.score - a.score);

  // --- toys out of the box and what makes them appealing
  const toys: ToySummary[] = context.toys
    .filter(toy => toy.loc !== "ToyBox" && context.toyAppeal[toy.id])
    .map(toy => ({
      id: toy.id,
      name: toy.data.name,
      label: toyLabel(toy),
      appeal: context.toyAppeal[toy.id],
      maxFreshness: toy.maxFreshness,
      held: toy.id === held?.id,
    }))
    .sort((a, b) => b.appeal.value - a.appeal.value);

  // --- headline + reason for the chosen action
  let headline: string;
  let reason: string;

  switch (decision.appraisalId) {
    case "approach": {
      const name = toyLabel(toyById(decision.target));
      headline = `Crawling toward the ${name}`;
      reason = `The ${name} is the best pick right now: appeal ${percent(considerationRaw(chosenResult, "appeal"))}, `
        + `closeness ${percent(considerationScore(chosenResult, "closeness"))}. `
        + `A nearby toy can beat a slightly better one that's far away, and crawling counts a little less (×${APPROACH_WEIGHT}) than grabbing a toy in reach.`
        + (chosenResult && chosenResult.inertia > 1
          ? ` Baby is already heading there, which adds ${percent(APPROACH_INERTIA)} so it doesn't keep changing its mind.`
          : "");
      break;
    }
    case "pickupToy": {
      const toy = toyById(decision.target);
      const name = toyLabel(toy);
      headline = `Picking up the ${name}`;
      reason = `The ${name} is within arm's reach and has an appeal of ${percent(context.toyValue[toy?.id ?? ""] ?? 0)}, `
        + `the best of what baby can grab.`;
      break;
    }
    case "play":
      headline = `Playing with the ${heldName}`;
      reason = `Baby is enjoying the ${heldName} (appeal ${percent(heldAppeal)}; above ${percent(NEUTRAL_APPEAL)} means it's lowering boredom). `
        + `Baby keeps playing until it stops being fun.`;
      break;
    case "dropToy":
      headline = `Dropping the ${heldName}`;
      reason = `Baby has stopped enjoying the ${heldName}: its appeal is down to ${percent(heldAppeal)}, `
        + `and below ${percent(NEUTRAL_APPEAL)} a toy makes baby more bored instead of less. `
        + `Baby will ignore it for ${DROP_COOLDOWN / 1000} seconds after dropping it.`;
      break;
    default: {
      headline = "Sitting and waiting";
      if (toys.length === 0) {
        reason = "There are no toys on the play mat. Drag one out of the toy box!";
      } else if (toys.every(toy => toy.appeal.recentlyDropped)) {
        reason = `Baby just dropped a toy and is ignoring it for ${DROP_COOLDOWN / 1000} seconds.`;
      } else {
        reason = `None of the toys on the mat would be fun right now (all at or below ${percent(NEUTRAL_APPEAL)} appeal). Try a fresh toy, or one baby isn't tired of.`;
      }
      reason += " Waiting is the fallback: baby only does it when every other option scores 0.";
    }
  }

  return { headline, reason, options, toys };
}
