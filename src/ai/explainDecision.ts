import type { CandidateResult, Decision } from "utilitai";
import type { Context } from "$ai/Reasoner";
import { DROP_THRESHOLD, PLAY_WEIGHT } from "$ai/Reasoner";
import { DROP_COOLDOWN, type ToyAppeal } from "$ai/toyAppeal";
import type { Position, ToyName, ToyState } from "$types";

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

export const toyLabel = (toy: ToyState | undefined) => toy ? TOY_LABELS[toy.data.name] ?? toy.data.name : "toy";

export type OptionSummary = {
  label: string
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
  held: boolean
}

export type DecisionExplanation = {
  headline: string
  reason: string
  options: OptionSummary[]
  toys: ToySummary[]
}

const percent = (value: number) => `${Math.round(Math.max(0, value) * 100)}%`;

/** The most appealing toy on or next to a grid tile (the toy a "move" to that tile is heading for). */
const toyNearTile = (context: Context, tile: Position): ToyState | undefined => {
  let best: ToyState | undefined;
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const cell = context.grid[tile.y + dy]?.[tile.x + dx];
      for (const item of cell?.items ?? []) {
        const toy = context.toys.find(t => t.id === item.id);
        if (toy && (!best || (context.toyValue[toy.id] ?? 0) > (context.toyValue[best.id] ?? 0))) best = toy;
      }
    }
  }
  return best;
}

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
  const held = baby.currentToy ? context.toys.find(t => t.id === baby.currentToy!.id) ?? baby.currentToy : undefined;
  const heldName = toyLabel(held);
  const heldAppeal = held ? context.toyValue[held.id] ?? 0 : 0;
  const toyById = (id: unknown) => context.toys.find(t => t.id === id);

  // --- options: group the raw candidates into things a person would recognise
  const options: OptionSummary[] = [];
  const moveByToy = new Map<string, OptionSummary>();
  const chosenMoveToy = decision.appraisalId === "move" ? toyNearTile(context, decision.target as Position) : undefined;

  for (const result of results) {
    switch (result.appraisalId) {
      case "move": {
        if (result.score <= 0) break;
        const toy = toyNearTile(context, result.target as Position);
        if (!toy) break;
        const existing = moveByToy.get(toy.id);
        const chosen = chosenMoveToy?.id === toy.id;
        if (!existing) {
          const option = { label: `Crawl toward the ${toyLabel(toy)}`, score: result.score, chosen };
          moveByToy.set(toy.id, option);
          options.push(option);
        } else {
          existing.score = Math.max(existing.score, result.score);
          existing.chosen ||= chosen;
        }
        break;
      }
      case "pickupToy":
        if (result.score <= 0) break;
        options.push({
          label: `Pick up the ${toyLabel(toyById(result.target))}`,
          score: result.score,
          chosen: decision.appraisalId === "pickupToy" && decision.target === result.target,
        });
        break;
      case "play":
        if (!held) break;
        options.push({ label: `Keep playing with the ${heldName}`, score: result.score, chosen: decision.appraisalId === "play" });
        break;
      case "dropToy":
        if (!held) break;
        options.push({ label: `Drop the ${heldName}`, score: result.score, chosen: decision.appraisalId === "dropToy" });
        break;
      case "idle":
        options.push({ label: "Sit and wait", score: 0, chosen: decision.appraisalId === "idle", fallback: true });
        break;
    }
  }
  options.sort((a, b) => Number(!!a.fallback) - Number(!!b.fallback) || b.score - a.score);

  // --- toys on the mat and what makes them appealing
  const toys: ToySummary[] = context.toys
    .filter(toy => toy.loc !== "ToyBox" && context.toyAppeal[toy.id])
    .map(toy => ({
      id: toy.id,
      name: toy.data.name,
      label: toyLabel(toy),
      appeal: context.toyAppeal[toy.id],
      held: toy.id === held?.id,
    }))
    .sort((a, b) => b.appeal.value - a.appeal.value);

  // --- headline + reason for the chosen action
  let headline: string;
  let reason: string;

  switch (decision.appraisalId) {
    case "move": {
      const name = toyLabel(chosenMoveToy);
      headline = `Crawling toward the ${name}`;
      reason = `Heading for the ${name} (appeal ${percent(context.toyValue[chosenMoveToy?.id ?? ""] ?? 0)}) is the best trade-off right now. `
        + `Every spot on the mat scores higher the closer it is to baby and the more appealing the toys next to it, so a nearby toy can beat a slightly better one that's far away.`;
      break;
    }
    case "pickupToy": {
      const toy = toyById(decision.target);
      const name = toyLabel(toy);
      headline = `Picking up the ${name}`;
      reason = `The ${name} is within arm's reach and has an appeal of ${percent(context.toyValue[toy?.id ?? ""] ?? 0)}, `
        + `the best of the toys next to baby.`;
      break;
    }
    case "play":
      headline = `Playing with the ${heldName}`;
      reason = `Baby is still enjoying the ${heldName} (appeal ${percent(heldAppeal)}). `
        + `Keeping a toy gets a ×${PLAY_WEIGHT} bonus, so baby won't switch for something only slightly better.`;
      break;
    case "dropToy":
      headline = `Dropping the ${heldName}`;
      reason = `Baby is bored of the ${heldName}: its appeal is down to ${percent(heldAppeal)}. `
        + `The further a held toy's appeal falls below ${percent(DROP_THRESHOLD)}, the stronger the urge to drop it, and now that urge beats wanting to keep playing. `
        + `Baby will ignore it for ${DROP_COOLDOWN / 1000} seconds after dropping it.`;
      break;
    default: {
      headline = "Sitting and waiting";
      if (toys.length === 0) {
        reason = "There are no toys on the play mat. Drag one out of the toy box!";
      } else if (toys.every(toy => toy.appeal.recentlyDropped)) {
        reason = `Baby just dropped a toy and is ignoring it for ${DROP_COOLDOWN / 1000} seconds.`;
      } else {
        reason = "Nothing on the mat is appealing enough to go after right now.";
      }
      reason += " Waiting is the fallback: baby only does it when every other option scores 0.";
    }
  }

  return { headline, reason, options, toys };
}
