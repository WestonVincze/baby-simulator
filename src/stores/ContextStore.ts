import { derived } from "svelte/store";
import { babyStore, gridStore, toyStore, type BabyStore, type GridStore, type ToyStore } from "$stores";
import { getToyAppeal, type ToyAppeal } from "$ai/toyAppeal";
import type { Context } from "$ai/Reasoner";

export const contextStore = derived<[BabyStore, ToyStore, GridStore], Context>(
  [babyStore, toyStore, gridStore],
  ([$babyStore, $toyStore, $gridStore]) => {
    const toyValue: Record<string, number> = {};
    const toyAppeal: Record<string, ToyAppeal> = {};
    const currentTime = performance.now();

    $toyStore.forEach((toy) => {
      if (toy.loc === "ToyBox") return;

      const appeal = getToyAppeal($babyStore, toy, currentTime);
      toyAppeal[toy.id] = appeal;
      toyValue[toy.id] = appeal.value;
    });

    return {
      baby: $babyStore,
      toys: $toyStore,
      grid: $gridStore,
      toyValue,
      toyAppeal,
    }
  }
);
