<script lang="ts">
  import type { ToyState } from "$types";
  import ToyIcon from "$icons/ToyIcon.svelte";
  import { toyStore, sfxStore, inspectedToyId } from "$stores";
  import { toyDrag } from "$actions/toyDrag";
  import { TOY_SIZE } from "$constants";

  export let toy: ToyState
  export let absolutePosition = false;

  const RING_SIZE = TOY_SIZE + 10;
  const RING_RADIUS = RING_SIZE / 2 - 3;
  const RING_LENGTH = 2 * Math.PI * RING_RADIUS;

  const handleClick = () => {
    if (toy.loc === "ToyBox") {
      inspectedToyId.set(toy.id);
      return;
    }

    if (toy.loc !== "PlayMat") return;

    const sound = Object.entries(toy.data.attributes).find(([, attribute]) => attribute.category === "Sound");
    if (sound) {
      toyStore.interactWithToy(toy.id);
      sfxStore.playSound(sound[0], "sfx");
    }
  }
</script>

<div
  data-toy-id={toy.id}
  class="toy"
  class:in-box={toy.loc === "ToyBox"}
  use:toyDrag={toy.id}
  on:click={handleClick}
  role="presentation"
  style="{absolutePosition
    ? `position: absolute;
       left: ${toy.position?.x - TOY_SIZE / 2}px;
       top: ${toy.position?.y - TOY_SIZE / 2}px;`
    : ""}"
  >
  <ToyIcon name={toy.data.name} />
</div>

<style>
  .toy {
    position: relative;
    cursor: grab;
    /* we handle drags ourselves; stop touch scrolling/zooming from stealing them */
    touch-action: none;
    user-select: none;
    -webkit-user-select: none;
  }
  /* in the toy box a horizontal swipe scrolls the box; a vertical one picks the toy up */
  .toy.in-box {
    touch-action: pan-x;
  }
  :global(.toy.dragging) {
    opacity: 0.35;
  }
</style>
