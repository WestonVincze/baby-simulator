<script lang="ts">
  import { afterUpdate, onMount, tick } from "svelte";
  import Toy from "./Toy.svelte";
  import ToyIcon from "$icons/ToyIcon.svelte";
  import { dragStore, inspectedToyId, toyBoxOrder, toyStore } from "$stores";
  import { toyLabel } from "$ai/explainDecision";
  import { TOY_SIZE } from "$constants";
  import type { ToyState } from "$types";

  const CUBBY_SIZE = TOY_SIZE + 14;
  const GAP = 8;
  /** Pastel cubby backs, repeating along the shelf */
  const CUBBY_COLORS = ["#d9a5b3", "#a993c4", "#93bfb4", "#e3bb92"];

  let shelfEl: HTMLDivElement;
  let canScrollLeft = false;
  let canScrollRight = false;

  onMount(() => {
    tick().then(updateArrows);

    const observer = new ResizeObserver(updateArrows);
    observer.observe(shelfEl);
    return () => observer.disconnect();
  });

  afterUpdate(updateArrows);

  // every toy has a home cubby, even while it's out on the mat
  $: cubbies = (() => {
    const placed = $toyBoxOrder.map(id => $toyStore.find(toy => toy.id === id)).filter((toy): toy is ToyState => !!toy);
    const unplaced = $toyStore.filter(toy => !$toyBoxOrder.includes(toy.id)).sort((a, b) => Number(a.id) - Number(b.id));
    return [...placed, ...unplaced];
  })();

  // --- drop preview: the target cubby lights up, and a toy living there nudges toward the cubby it would swap into
  $: preview = $dragStore?.zone === "ToyBox" && $dragStore.targetCubby !== null ? $dragStore : null;
  $: draggedFrom = preview ? cubbies.findIndex(toy => toy.id === preview!.id) : -1;
  $: draggedToy = preview ? cubbies[draggedFrom] : undefined;

  const nudgeFor = (index: number, toy: ToyState) => {
    if (!preview || index !== preview.targetCubby || toy.id === preview.id || toy.loc !== "ToyBox") return "";
    const direction = draggedFrom < index ? -1 : 1;
    return `translateX(${direction * 12}px) scale(0.85)`;
  };

  // --- scroll arrows: only when the shelf doesn't fit
  function updateArrows() {
    if (!shelfEl) return;
    const { scrollLeft, scrollWidth, clientWidth } = shelfEl;
    canScrollLeft = scrollLeft > 1;
    canScrollRight = scrollLeft + clientWidth < scrollWidth - 1;
  }

  // where an in-flight smooth scroll is heading, so quick repeated clicks keep going
  let scrollTarget: number | null = null;

  function scrollByPage(direction: -1 | 1) {
    if (!shelfEl) return;
    const max = shelfEl.scrollWidth - shelfEl.clientWidth;
    const page = Math.max(CUBBY_SIZE + GAP, shelfEl.clientWidth - (CUBBY_SIZE + GAP));
    let target = (scrollTarget ?? shelfEl.scrollLeft) + direction * page;
    // don't leave a sliver: within one cubby of either end, go all the way
    if (target > max - CUBBY_SIZE) target = max;
    if (target < CUBBY_SIZE) target = 0;
    scrollTarget = target;
    shelfEl.scrollTo({ left: target, behavior: "smooth" });
  }

  function handleScroll() {
    if (scrollTarget !== null && Math.abs(shelfEl.scrollLeft - scrollTarget) < 1) scrollTarget = null;
    updateArrows();
  }

  const whereIs = (toy: ToyState) => toy.loc === "Baby" ? "with baby" : "on the play mat";
</script>

<div class="toy-box-container">
  <div
    bind:this={shelfEl}
    class="shelf"
    class:drop-target={preview}
    data-dropzone="ToyBox"
    on:scroll={handleScroll}
    on:scrollend={() => scrollTarget = null}
    role="list"
    aria-label="Toy shelf"
    style="--cubby-size: {CUBBY_SIZE}px; --gap: {GAP}px;"
  >
    <div class="cubbies">
      {#each cubbies as toy, index (toy.id)}
        <div
          class="cubby"
          class:target={preview?.targetCubby === index}
          class:empty={toy.loc !== "ToyBox"}
          data-cubby={toy.id}
          role="listitem"
          style="--cubby-color: {CUBBY_COLORS[index % CUBBY_COLORS.length]}"
        >
          {#if toy.loc === "ToyBox"}
            <div class="contents" style="transform: {nudgeFor(index, toy)}">
              <Toy {toy} />
            </div>
          {:else if preview?.targetCubby === index && draggedToy && draggedToy.id !== toy.id}
            <!-- an empty cubby being dropped into: preview the toy that's arriving -->
            <div class="silhouette arriving" aria-hidden="true"><ToyIcon name={draggedToy.data.name} /></div>
          {:else}
            <button
              class="silhouette"
              on:click={() => inspectedToyId.set(toy.id)}
              title="The {toyLabel(toy)} is {whereIs(toy)}"
              aria-label="Empty cubby: the {toyLabel(toy)} is {whereIs(toy)}. Inspect it"
            >
              <ToyIcon name={toy.data.name} />
            </button>
          {/if}
        </div>
      {/each}
    </div>
  </div>
  {#if canScrollLeft}
    <button class="scroll-btn left" on:click={() => scrollByPage(-1)} aria-label="Scroll toy shelf left">
      <svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z"/></svg>
    </button>
  {/if}
  {#if canScrollRight}
    <button class="scroll-btn right" on:click={() => scrollByPage(1)} aria-label="Scroll toy shelf right">
      <svg viewBox="0 0 24 24" width="24" height="24"><path fill="currentColor" d="M8.59 16.59L10 18l6-6-6-6-1.41 1.41L13.17 12z"/></svg>
    </button>
  {/if}
</div>

<style>
  .toy-box-container {
    position: absolute;
    bottom: 0;
    left: 0;
    right: 0;
    display: flex;
    justify-content: center;
    filter: drop-shadow(0 -4px 8px rgba(0,0,0,0.5));
  }
  .shelf {
    position: relative;
    max-width: 100%;
    padding: 8px 12px;
    /* the shelf's frame: a lighter top rail over a darker body */
    background: #8a5a73;
    border-top: 4px solid #a8728e;
    border-radius: 14px 14px 0 0;
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: thin;
    scroll-snap-type: x proximity;
    scroll-padding: 0 12px;
    transition: background-color 0.15s;
  }
  .shelf.drop-target {
    background: #9b6984;
  }
  .shelf::-webkit-scrollbar {
    height: 4px;
  }
  .shelf::-webkit-scrollbar-thumb {
    background: rgba(0, 0, 0, 0.2);
    border-radius: 2px;
  }
  .cubbies {
    display: flex;
    gap: var(--gap);
    width: max-content;
  }
  .cubby {
    flex-shrink: 0;
    width: var(--cubby-size);
    height: var(--cubby-size);
    border-radius: 8px;
    background: var(--cubby-color);
    /* depth: the back of the cubby is in shadow, the bottom edge catches light */
    box-shadow: inset 0 8px 10px rgba(0, 0, 0, 0.28), inset 0 -3px 0 rgba(255, 255, 255, 0.25);
    display: flex;
    align-items: center;
    justify-content: center;
    scroll-snap-align: start;
    transition: box-shadow 0.15s, transform 0.15s;
  }
  .cubby.empty {
    background: color-mix(in srgb, var(--cubby-color) 55%, #4a2a3d);
  }
  .cubby.target {
    box-shadow: inset 0 8px 10px rgba(0, 0, 0, 0.28), 0 0 0 3px #fff, 0 0 12px rgba(255, 255, 255, 0.7);
    transform: translateY(-2px);
  }
  .contents {
    transition: transform 0.15s ease-out;
  }
  .silhouette {
    display: flex;
    align-items: center;
    justify-content: center;
    min-width: 0;
    padding: 0;
    border: none;
    background: none;
    cursor: pointer;
    /* a faint outline of the toy that's out of its cubby */
    filter: grayscale(1) brightness(0.4);
    opacity: 0.35;
  }
  .silhouette:hover {
    opacity: 0.55;
  }
  .silhouette.arriving {
    filter: none;
    opacity: 0.5;
    cursor: default;
  }
  .scroll-btn {
    position: absolute;
    top: 50%;
    transform: translateY(-50%);
    z-index: 10;
    border: none;
    border-radius: 6px;
    background: rgba(0, 0, 0, 0.4);
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background 0.15s;
    padding: 0 8px;
    height: 60px;
    min-width: unset;
  }
  .scroll-btn:hover {
    background: rgba(0, 0, 0, 0.55);
  }
  .scroll-btn.left {
    left: 4px;
  }
  .scroll-btn.right {
    right: 4px;
  }
</style>
