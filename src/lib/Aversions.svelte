<script lang="ts">
  import { babyStore } from "$stores";
  import type { AttributeCategory } from "$types";
  import ProgressBar from "./ProgressBar.svelte";

  $: currentToyAttributes = $babyStore.currentToy ? Object.keys($babyStore.currentToy.data.attributes) : [];

  $: groupedAversions = Object.entries($babyStore.aversions).reduce((acc, [aversion, attribute]) => {
    if (!attribute || attribute.value <= 0) return acc;
    (acc[attribute.category] ??= []).push({ aversion, value: attribute.value });
    return acc;
  }, {} as Partial<Record<AttributeCategory, { aversion: string, value: number }[]>>);

  let collapsedCategories: Record<string, boolean> = {};
</script>

<div class="aversions">
  <p class="intro">
    While baby plays with a toy, baby gets tired of its attributes (shapes, colours, sounds…). Tired attributes satisfy less boredom and make toys less appealing. They wear off while baby plays with something else.
    <span class="legend"><span class="swatch current" /> on the toy baby is holding</span>
  </p>

  {#if Object.keys(groupedAversions).length === 0}
    <p class="empty">Baby isn't tired of anything yet.</p>
  {/if}

  {#each Object.entries(groupedAversions) as [category, aversions]}
    <button class="accordion" on:click={() => collapsedCategories[category] = !collapsedCategories[category]}>
      {category}s {collapsedCategories[category] ? "▲" : "▼"}
    </button>
    {#if !collapsedCategories[category]}
      {#each aversions ?? [] as { aversion, value }}
        <div class="row">
          <span>{aversion}</span>
          <span class="bar">
            <ProgressBar min={value} max={1} color={currentToyAttributes.includes(aversion) ? "tomato" : "slateblue"} />
          </span>
          <span class="score">{Math.round(value * 100)}%</span>
        </div>
      {/each}
    {/if}
  {/each}
</div>

<style>
  .aversions {
    font-size: 0.9rem;
  }
  .intro {
    opacity: 0.8;
    line-height: 1.35;
    margin-bottom: 10px;
  }
  .legend {
    display: flex;
    align-items: center;
    gap: 6px;
    margin-top: 4px;
    font-size: 0.8rem;
  }
  .swatch {
    width: 14px;
    height: 8px;
    border-radius: 4px;
    background: tomato;
  }
  .accordion {
    width: 100%;
    text-align: left;
    border: none;
    padding: 4px 0;
    font-size: 1.1rem;
  }
  .row {
    display: grid;
    grid-template-columns: 1fr 80px 38px;
    align-items: center;
    gap: 6px;
    padding: 2px 0;
  }
  .score {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .empty {
    font-style: italic;
    opacity: 0.8;
  }
</style>
