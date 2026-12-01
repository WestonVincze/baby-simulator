<script lang="ts">
  import { onDestroy, onMount } from "svelte";
  import { babyStore, gameStore, mainMenu, sfxStore, contextStore, toyStore, debugStore } from "$stores";
  import Modal from "$lib/Modal.svelte";
  import { brainReasoner } from "$ai/Reasoner";
  import { ActionSystem } from "$ai/Actions/ActionSystem";
  import { get } from "svelte/store";
  import Simulation from "./Simulation.svelte";
  import Explain from "./Explain.svelte";
  import DecisionChart from "$lib/DecisionChart.svelte";
  import { toyLabel } from "$ai/explainDecision";

  export let mode: "explain" | "simulation" = "explain";

  const TICK_MS = 100;
  let showDebugScreen = false;
  let showPauseMenu = false;
  let sfxVolume = 0.3;

  let isPaused = false;

  const unsubscribeGame = gameStore.subscribe(data => {
    isPaused = data.isPaused;
  })

  const handleVolumeChange = (event: Event) => {
    const target = event.target as HTMLInputElement;
    sfxVolume = parseFloat(target.value);
    sfxStore.setVolume('sfx', sfxVolume);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === '`') {
      toggleDebug();
    }
    if (event.key === 'Escape') {
      togglePause();
    }
  };

  // the pause menu always pauses; closing it resumes (the play/pause button pauses without the menu)
  const togglePause = () => {
    showPauseMenu = !showPauseMenu;
    gameStore.setPaused(showPauseMenu);
  }

  const toggleDebug = () => {
    gameStore.toggleDebug();
    showDebugScreen = !showDebugScreen;
  }

  const update = setInterval(() => {
    if (isPaused) return;
    // update baby's aversion scores and each toy's freshness
    babyStore.updateStats(TICK_MS / 1000);
    toyStore.updateFreshness(TICK_MS / 1000);

    const context = get(contextStore);
    const decision = brainReasoner.decide(context);

    if (showDebugScreen) {
      debugStore.setAppraisals(brainReasoner.evaluate(context).map(result => ({
        name: result.target === undefined
          ? result.appraisalId
          : `${result.appraisalId} (${toyLabel(context.toys.find(toy => toy.id === result.target))})`,
        score: result.score,
        considerations: result.considerations.map(c => ({ name: c.name ?? "?", score: c.score })),
      })));
    }

    if (!decision) return;

    ActionSystem.executeAction(decision);
  }, TICK_MS)

  onMount(() => {
    window.addEventListener('keydown', handleKeyDown);
  });

  onDestroy(() => {
    window.removeEventListener('keydown', handleKeyDown);
    unsubscribeGame();
    clearInterval(update);
  });
</script>

{#if mode === "explain"}
  <Explain />
{:else if mode === "simulation"}
  <Simulation />
{/if}

{#if showDebugScreen}
  <DecisionChart />
{/if}

{#if showPauseMenu}
  <Modal title="Paused" onClose={() => togglePause()}>
    <div class="button-group">
      <button on:click={() => babyStore.resetBabyStore()}>Reset</button>
      <button on:click={() => mainMenu()}>Quit</button>
    </div>
    <div class="slider">
      <label for="volume-slider">Volume:</label>
      <input
        id="volume-slider"
        type="range"
        min="0"
        max="1"
        step="0.01"
        bind:value={sfxVolume}
        on:input={handleVolumeChange}
      />
    </div>
  </Modal>
{/if}

<style>
  .button-group {
    flex-direction: row;
  }
  .button-group > button {
    flex-grow: 1;
  }
  .slider {
    display: flex;
    margin-top: 15px;
    align-content: center;
    justify-content: center;
    gap: 15px;
  }
</style>
