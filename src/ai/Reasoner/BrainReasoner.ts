import type { ToyAppeal } from "$ai/toyAppeal"
import { DistanceConsideration } from "$ai/Considerations"
import { calculateDistance } from "$helpers"
import type { BabyData, ToyState } from "$types"
import { Reasoner, type Action, type IAppraisal, type IConsideration } from "utilitai"

export interface Context {
  baby: BabyData
  toys: ToyState[]
  toyValue: Record<string, number>
  /** Breakdown of each toyValue, used to explain decisions */
  toyAppeal: Record<string, ToyAppeal>
  /** The toy the player is dragging, which baby can't grab */
  draggedToyId: string | null
  /** Logical size of the play mat, used to scale distances */
  playMat: { width: number, height: number }
}

/** Appeal of a toy that's neither fun nor boring (see enjoymentToAppeal) */
export const NEUTRAL_APPEAL = 0.5;
/** Bonus multiplier for continuing to play with the held toy */
export const PLAY_WEIGHT = 1.2;
/**
 * Dropping scores DROP_URGE - appeal, playing scores PLAY_WEIGHT × appeal.
 * They tie at NEUTRAL_APPEAL, so baby drops a toy exactly when it stops enjoying it.
 */
const DROP_URGE = (1 + PLAY_WEIGHT) * NEUTRAL_APPEAL;

/** Curve for wanting a toy baby isn't holding: 0 at neutral appeal or below (it wouldn't be fun), 1 at 100% */
const onlyIfFun = (appeal: number) => (appeal - NEUTRAL_APPEAL) / (1 - NEUTRAL_APPEAL);
/** Toys closer than this (logical px) can be picked up; matches BabyStore.pickupToy's limit */
export const PICKUP_RANGE = 90;
/** Crawling takes effort: an approach scores a bit lower than picking up an equally appealing toy */
export const APPROACH_WEIGHT = 0.8;
/** Score bonus for the toy baby is already crawling toward, so it doesn't flip-flop between similar toys */
export const APPROACH_INERTIA = 0.15;

const distanceToToy = (context: Context, toy: ToyState) => calculateDistance(context.baby.position, toy.position);

/** Toys lying on the mat (not in the toy box, not held, not being dragged by the player) */
const toysOnMat = (context: Context) => context.toys.filter(toy => toy.loc === "PlayMat" && toy.id !== context.draggedToyId);

const heldToyAppeal: IConsideration<Context> = {
  name: "held toy appeal",
  evaluate: (context) => {
    if (!context.baby.currentToy) return 0;

    return context.toyValue[context.baby.currentToy.id] || 0;
  },
}

// targets are toy ids (stable across store updates, so the reasoner's history/inertia can track them)
const toyAppeal: IConsideration<Context, string> = {
  name: "appeal",
  evaluate: (context, { target: toyId }) => context.toyValue[toyId] || 0,
}

const closeness: IConsideration<Context, string> = {
  name: "closeness",
  // 1 = within reach, 0 = the far corner of the mat
  evaluate: (context, { target: toyId }) => {
    const toy = context.toys.find(toy => toy.id === toyId);
    if (!toy) return 0;

    return DistanceConsideration(
      context.baby.position,
      toy.position,
      PICKUP_RANGE,
      Math.hypot(context.playMat.width, context.playMat.height),
    );
  },
}

const boredOfHeldToy: IConsideration<Context> = {
  name: "boredom with held toy",
  evaluate: (context) => {
    const currentToy = context.baby.currentToy;

    if (!currentToy) return 0;

    return Math.max(0, DROP_URGE - context.toyValue[currentToy.id]);
  },
}

const appraisals: IAppraisal<Context, Action, any>[] = [
  {
    id: "play",
    action: { type: "play" },
    considerations: [heldToyAppeal],
    weight: PLAY_WEIGHT,
  },
  {
    // targets: toys within arm's reach (only when baby's hands are free)
    id: "pickupToy",
    action: { type: "pickupToy" },
    targets: (context) => context.baby.currentToy
      ? []
      : toysOnMat(context).filter(toy => distanceToToy(context, toy) <= PICKUP_RANGE).map(toy => toy.id),
    considerations: [{ consideration: toyAppeal, curve: onlyIfFun }],
  },
  {
    id: "dropToy",
    action: { type: "dropToy" },
    considerations: [boredOfHeldToy],
  },
  {
    // targets: toys out of reach (only when baby's hands are free)
    id: "approach",
    action: { type: "approach" },
    targets: (context) => context.baby.currentToy
      ? []
      : toysOnMat(context).filter(toy => distanceToToy(context, toy) > PICKUP_RANGE).map(toy => toy.id),
    considerations: [{ consideration: toyAppeal, curve: onlyIfFun }, closeness],
    weight: APPROACH_WEIGHT,
    inertia: APPROACH_INERTIA,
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
