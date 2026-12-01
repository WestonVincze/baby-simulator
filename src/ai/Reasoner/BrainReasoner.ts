import { MoveAppraisal } from "$ai/Appraisals/MoveAppraisal"
import { gridStore } from "$stores"
import type { ToyAppeal } from "$ai/toyAppeal"
import type { BabyData, Grid, Position, ToyState } from "$types"
import { Reasoner, type Action, type IAppraisal, type IConsideration } from "utilitai"

export interface Context {
  baby: BabyData
  toys: ToyState[]
  toyValue: Record<string, number>
  /** Breakdown of each toyValue, used to explain decisions */
  toyAppeal: Record<string, ToyAppeal>
  grid: Grid
}

/** Toy appeal below this makes baby want to drop the toy it's holding */
export const DROP_THRESHOLD = 0.5;
/** Bonus multiplier for continuing to play with the held toy */
export const PLAY_WEIGHT = 1.2;

const currentToyValueConsideration: IConsideration<Context> = {
  name: "currentToyValue",
  evaluate: (context) => {
    if (!context.baby.currentToy) return 0;

    return context.toyValue[context.baby.currentToy.id] || 0;
  },
}

const toyValueConsideration: IConsideration<Context, string> = {
  name: "toyValue",
  evaluate: (context, { target: toyId }) => context.toyValue[toyId] || 0,
}

const dropToyConsideration: IConsideration<Context> = {
  name: "dropToy",
  evaluate: (context) => {
    const currentToy = context.baby.currentToy;

    if (!currentToy) return 0;

    return Math.max(0, DROP_THRESHOLD - context.toyValue[currentToy.id]);
  },
}

const moveConsideration: IConsideration<Context, Position> = {
  name: "move",
  evaluate: (context, { target }) => {
    const score = MoveAppraisal(context, target);
    gridStore.setTileValue(target.x, target.y, parseFloat(score.toFixed(2)));
    return score;
  },
}

const appraisals: IAppraisal<Context, Action, any>[] = [
  {
    id: "play",
    action: { type: "play" },
    considerations: [currentToyValueConsideration],
    weight: PLAY_WEIGHT,
  },
  {
    // targets: ids of toys within one tile of the baby
    id: "pickupToy",
    action: { type: "pickupToy" },
    targets: (context) => {
      const { x, y } = gridStore.getGridCoordinates(context.baby.position.x, context.baby.position.y);
      return gridStore.getItemsWithinOneTile(x, y).map(item => item.id);
    },
    considerations: [toyValueConsideration],
  },
  {
    id: "dropToy",
    action: { type: "dropToy" },
    considerations: [dropToyConsideration],
  },
  {
    // targets: every tile on the play mat
    id: "move",
    action: { type: "move" },
    targets: (context) => context.grid.flatMap(row => row.map(tile => tile.position)),
    considerations: [moveConsideration],
  },
  {
    // fallback tier: only chosen when nothing above scores > 0
    id: "idle",
    action: { type: "idle" },
    considerations: [],
    priority: -1,
  },
];

export const brainReasoner = new Reasoner<Context>(appraisals);
