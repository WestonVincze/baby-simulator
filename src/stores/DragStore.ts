import { writable } from "svelte/store";
import type { DropZone } from "$types";

export type DragState = {
  /** Toy being dragged */
  id: string
  /** Drop zone under the pointer, or null when over nothing droppable */
  zone: DropZone | null
  /** Toy box cubby (0 = first) the toy would drop into, when over the toy box */
  targetCubby: number | null
}

/** The toy the player is dragging right now, or null */
export const dragStore = writable<DragState | null>(null);

const createToyBoxOrder = () => {
  const { subscribe, set } = writable<string[]>([]);

  return {
    subscribe,
    reset: () => set([]),
    place: (id: string, index: number, cubbyIds: string[]) => {
      const order = [...cubbyIds];
      const from = order.indexOf(id);
      if (from === -1 || index < 0 || index >= order.length || from === index) return set(order);
      [order[from], order[index]] = [order[index], order[from]];
      set(order);
    },
  };
}

export const toyBoxOrder = createToyBoxOrder();
