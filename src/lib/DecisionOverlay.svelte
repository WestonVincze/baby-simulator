<script lang="ts">
  import { explanationStore } from "$ai/explanationStore";

  const STORAGE_KEY = "baby-sim:decision-overlay-hidden";

  let hidden = false;
  try { hidden = localStorage.getItem(STORAGE_KEY) === "true"; } catch {}

  const setHidden = (value: boolean) => {
    hidden = value;
    try { localStorage.setItem(STORAGE_KEY, String(value)); } catch {}
  };

  $: explanation = $explanationStore.explanation;
</script>

{#if hidden}
  <button class="show" on:click={() => setHidden(false)}>What's baby thinking?</button>
{:else}
  <div class="overlay" aria-live="polite">
    <div class="text">
      <p class="headline">{explanation?.headline ?? "Waiting for baby's first decision…"}</p>
      {#if explanation}
        <p class="reason">{explanation.reason}</p>
      {/if}
    </div>
    <button class="hide" on:click={() => setHidden(true)} aria-label="Hide explanation">Hide</button>
  </div>
{/if}

<style>
  .overlay {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    z-index: 6;
    display: flex;
    gap: 10px;
    align-items: flex-start;
    padding: 10px 12px;
    background: linear-gradient(#2a1424e6, #2a1424b3);
    border-bottom: 3px solid #BB8493;
    font-size: 0.95rem;
    /* let drags and clicks reach the mat underneath */
    pointer-events: none;
  }
  .text {
    flex: 1;
    min-width: 0;
  }
  .headline {
    font-weight: 700;
    font-size: 1.05rem;
  }
  .reason {
    opacity: 0.85;
    line-height: 1.35;
    margin-top: 2px;
  }
  button {
    pointer-events: auto;
    min-width: 0;
    font-size: 0.95rem;
    padding: 2px 10px;
    border-width: 1px;
    background: #0004;
  }
  .show {
    position: absolute;
    top: 8px;
    right: 8px;
    z-index: 6;
  }
</style>
