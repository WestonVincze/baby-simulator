<script lang="ts">
  import { babyStore } from "$stores";
  import ProgressBar from "./ProgressBar.svelte";
</script>

<div class="preferences">
  <p class="intro">
    Baby likes toys with these attributes. Liked attributes raise a toy's appeal, and baby gets tired of them more slowly.
  </p>
  {#each Object.entries($babyStore.preferences) as [preference, { value, category }]}
    <div class="row">
      <span>{preference} <small>{category.toLowerCase()}</small></span>
      <span class="bar"><ProgressBar min={value} max={1} color="#BB8493" /></span>
      <span class="score">{Math.round(value * 100)}%</span>
    </div>
  {/each}
</div>

<style>
  .preferences {
    font-size: 0.9rem;
  }
  .intro {
    opacity: 0.8;
    line-height: 1.35;
    margin-bottom: 10px;
  }
  .row {
    display: grid;
    grid-template-columns: 1fr 80px 38px;
    align-items: center;
    gap: 6px;
    padding: 3px 0;
  }
  small {
    opacity: 0.6;
  }
  .score {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
</style>
