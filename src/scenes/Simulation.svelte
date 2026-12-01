<script lang="ts">
  import { babyStore, gameStore } from "$stores";
  import PlayMat from "$lib/PlayMat.svelte";
  import ToyBox from "$lib/ToyBox.svelte";
  import ProgressBar from "$lib/ProgressBar.svelte";
  import ToyInspector from "$lib/ToyInspector.svelte";

  /** Explain mode extras, e.g. max-freshness rings in the toy box */
  export let explain = false;
</script>

<div class="game">
  <div class="boredom">
    <button
      class="play-pause"
      on:click={gameStore.togglePause}
      aria-label={$gameStore.isPaused ? "Play" : "Pause"}
      title={$gameStore.isPaused ? "Play" : "Pause"}
    >
      {#if $gameStore.isPaused}
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M8 5v14l11-7z" /></svg>
      {:else}
        <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="currentColor" d="M6 5h4v14H6zm8 0h4v14h-4z" /></svg>
      {/if}
    </button>
    <h2>Boredom</h2>
    <div class="bar">
      <ProgressBar min={$babyStore.boredom} max={1} height={"20px"} color="#BB8493"/>
    </div>
  </div>
  <PlayMat>
    <slot name="mat-overlay" />
  </PlayMat>
  <ToyBox showFreshness={explain} />
  <ToyInspector />
</div>

<style>
  .game {
    width: 100%;
    height: 100svh;
    max-width: 1200px;
    margin: 0 auto;
  }
  .boredom {
    display: flex;
    justify-content: center;
    align-items: center;
    flex-direction: row;
    gap: 15px;
    padding: 0 25px 0 10px;
  }
  .boredom .bar {
    flex-grow: 1;
  }
  .play-pause {
    min-width: 0;
    width: 34px;
    height: 34px;
    padding: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    border-width: 2px;
    border-radius: 50%;
    margin: 4px 0;
  }
</style>
