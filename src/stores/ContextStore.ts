import { derived } from "svelte/store";
import { babyStore, type BabyStore } from "./BabyStore";
import { toyStore, type ToyStore } from "./ToyStore";
import { playMatStore } from "./PlayMatStore";
import { dragStore } from "./DragStore";
import { getToyAppeal, type ToyAppeal } from "$ai/toyAppeal";
import type { Context } from "$ai/Reasoner";

export const contextStore = derived<[BabyStore, ToyStore, typeof playMatStore, typeof dragStore], Context>(
  [babyStore, toyStore, playMatStore, dragStore],
  ([$babyStore, $toyStore, $playMatStore, $dragStore]) => {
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
      playMat: { width: $playMatStore.logicalWidth, height: $playMatStore.logicalHeight },
      draggedToyId: $dragStore?.id ?? null,
      toyValue,
      toyAppeal,
    }
  }
);
