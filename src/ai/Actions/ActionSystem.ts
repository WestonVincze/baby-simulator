import { calculateDistance, randomizePosition } from "$helpers";
import { PICKUP_RANGE } from "$ai/Reasoner";
import { babyStore, toyStore } from "$stores";
import { get } from "svelte/store";
import type { Decision } from "utilitai";

export const ActionSystem = {
  executeAction: ({ action, target }: Decision) => {
    const baby = get(babyStore);
    switch (action.type) {
      case 'approach': {
        const toy = toyStore.getToyById(target as string);
        if (!toy || toy.loc !== "PlayMat") break;

        babyStore.updatePosition(toy.position);
        break;
      }
      case 'pickupToy': {
        const toy = toyStore.getToyById(target as string);
        if (!toy || toy.loc !== "PlayMat" || baby.currentToy) break;
        if (calculateDistance(baby.position, toy.position) > PICKUP_RANGE) break;

        babyStore.pickupToy(toy);
        toyStore.moveToy(toy.id, "Baby", baby.position.x, baby.position.y);
        break;
      }
      case 'dropToy': {
        if (!baby.currentToy) break;

        const { x, y } = randomizePosition(baby.position);
        toyStore.dropToy(baby.currentToy.id, x, y);
        babyStore.dropToy();
        break;
      }
      case 'idle':
      case 'play':
        break;
      default:
        console.error(`Unknown action: ${action.type}`);
    }
  },
};
