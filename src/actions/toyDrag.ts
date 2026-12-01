import type { Action } from "svelte/action";
import { get } from "svelte/store";
import { dragStore, playMatStore, toyBoxOrder, toyStore } from "$stores";
import { TOY_SIZE } from "$constants";
import type { DropZone } from "$types";

/** Pointer movement (px) before a press becomes a drag; anything less is a tap/click */
const DRAG_THRESHOLD = 6;
/** Distance (px) from the toy box's edge where dragging scrolls it */
const AUTO_SCROLL_EDGE = 48;
const AUTO_SCROLL_STEP = 10;

type ZoneInfo = { zone: DropZone, element: HTMLElement };

const zoneAt = (x: number, y: number): ZoneInfo | null => {
  const element = document.elementFromPoint(x, y)?.closest<HTMLElement>("[data-dropzone]");
  if (!element) return null;
  return { zone: element.dataset.dropzone as DropZone, element };
}

const cubbiesIn = (box: HTMLElement) => [...box.querySelectorAll<HTMLElement>("[data-cubby]")];

/** The toy that owns each cubby, in on-screen order */
const cubbyOwners = (box: HTMLElement) => cubbiesIn(box).map(cubby => cubby.dataset.cubby!);

/**
 * The cubby a toy dropped at `clientX` would go into: the one whose centre is nearest.
 * Cubbies never move during the preview (only their contents do), so this doesn't jitter.
 */
const cubbyAt = (box: HTMLElement, clientX: number) => {
  let nearest = 0;
  let nearestDistance = Infinity;
  cubbiesIn(box).forEach((cubby, index) => {
    const rect = cubby.getBoundingClientRect();
    const distance = Math.abs(clientX - (rect.left + rect.width / 2));
    if (distance < nearestDistance) {
      nearest = index;
      nearestDistance = distance;
    }
  });
  return nearest;
}

const playMatPosition = (mat: HTMLElement, clientX: number, clientY: number) => {
  const rect = mat.getBoundingClientRect();
  const { logicalWidth, logicalHeight } = get(playMatStore);
  const half = TOY_SIZE / 2;
  return {
    x: Math.max(half, Math.min(logicalWidth - half, ((clientX - rect.left) / rect.width) * logicalWidth)),
    y: Math.max(half, Math.min(logicalHeight - half, ((clientY - rect.top) / rect.height) * logicalHeight)),
  };
}

/** A click right after a drag ends would open the inspector / squeak; swallow it */
const suppressNextClick = () => {
  const swallow = (event: MouseEvent) => {
    event.stopPropagation();
    event.preventDefault();
  };
  window.addEventListener("click", swallow, { capture: true, once: true });
  setTimeout(() => window.removeEventListener("click", swallow, { capture: true }), 0);
}

/**
 * Makes a toy draggable between the play mat and the toy box, with mouse or touch.
 * A press that barely moves stays a normal click. In the toy box, horizontal swipes
 * scroll the box (touch-action: pan-x on the toy), vertical ones pick the toy up.
 */
export const toyDrag: Action<HTMLElement, string> = (node, toyId) => {
  let id = toyId;
  let pointerId: number | null = null;
  let start = { x: 0, y: 0 };
  let ghost: HTMLElement | null = null;
  let grabOffset = { x: 0, y: 0 };

  const moveGhost = (x: number, y: number) => {
    if (!ghost) return;
    ghost.style.transform = `translate(${x - grabOffset.x}px, ${y - grabOffset.y}px) scale(1.1)`;
  };

  const startDrag = (x: number, y: number) => {
    const rect = node.getBoundingClientRect();
    grabOffset = { x: start.x - rect.left, y: start.y - rect.top };
    ghost = node.cloneNode(true) as HTMLElement;
    Object.assign(ghost.style, {
      position: "fixed", left: "0", top: "0", margin: "0",
      width: `${rect.width}px`, height: `${rect.height}px`,
      pointerEvents: "none", zIndex: "10000", opacity: "0.9",
      filter: "drop-shadow(0 8px 10px rgba(0,0,0,0.45))",
      transition: "none",
    });
    document.body.appendChild(ghost);
    moveGhost(x, y);
    node.classList.add("dragging");
    dragStore.set({ id, zone: null, targetCubby: null });
  };

  const onPointerMove = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;

    if (!ghost) {
      if (Math.hypot(event.clientX - start.x, event.clientY - start.y) < DRAG_THRESHOLD) return;
      startDrag(event.clientX, event.clientY);
    }
    event.preventDefault();
    moveGhost(event.clientX, event.clientY);

    const over = zoneAt(event.clientX, event.clientY);
    let targetCubby: number | null = null;
    if (over?.zone === "ToyBox") {
      const box = over.element;
      const rect = box.getBoundingClientRect();
      if (event.clientX < rect.left + AUTO_SCROLL_EDGE) box.scrollLeft -= AUTO_SCROLL_STEP;
      else if (event.clientX > rect.right - AUTO_SCROLL_EDGE) box.scrollLeft += AUTO_SCROLL_STEP;
      targetCubby = cubbyAt(box, event.clientX);
    }
    dragStore.set({ id, zone: over?.zone ?? null, targetCubby });
  };

  const onPointerUp = (event: PointerEvent) => {
    if (event.pointerId !== pointerId) return;

    if (ghost) {
      const over = zoneAt(event.clientX, event.clientY);
      if (over?.zone === "PlayMat") {
        const { x, y } = playMatPosition(over.element, event.clientX, event.clientY);
        toyStore.moveToy(id, "PlayMat", x, y);
      } else if (over?.zone === "ToyBox") {
        toyBoxOrder.place(id, cubbyAt(over.element, event.clientX), cubbyOwners(over.element));
        toyStore.moveToy(id, "ToyBox", 0, 0);
      }
      // dropped anywhere else: the toy stays where it was
      suppressNextClick();
    }
    finish();
  };

  const finish = () => {
    ghost?.remove();
    ghost = null;
    pointerId = null;
    node.classList.remove("dragging");
    dragStore.set(null);
    window.removeEventListener("pointermove", onPointerMove);
    window.removeEventListener("pointerup", onPointerUp);
    window.removeEventListener("pointercancel", finish);
  };

  const onPointerDown = (event: PointerEvent) => {
    if (event.button !== 0 || pointerId !== null) return;
    pointerId = event.pointerId;
    start = { x: event.clientX, y: event.clientY };
    window.addEventListener("pointermove", onPointerMove, { passive: false });
    window.addEventListener("pointerup", onPointerUp);
    // e.g. the browser took over a horizontal swipe to scroll the toy box
    window.addEventListener("pointercancel", finish);
  };

  // stop the browser's native image drag from hijacking the gesture
  const onNativeDragStart = (event: DragEvent) => event.preventDefault();

  node.addEventListener("pointerdown", onPointerDown);
  node.addEventListener("dragstart", onNativeDragStart);

  return {
    update(newId: string) {
      id = newId;
    },
    destroy() {
      if (pointerId !== null) finish();
      node.removeEventListener("pointerdown", onPointerDown);
      node.removeEventListener("dragstart", onNativeDragStart);
    },
  };
}
