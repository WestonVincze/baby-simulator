<script lang="ts">
  import Simulation from "./Simulation.svelte";
  import DecisionOverlay from "$lib/DecisionOverlay.svelte";
  import DecisionDetails from "$lib/DecisionDetails.svelte";
  import Preferences from "$lib/Preferences.svelte";
  import Aversions from "$lib/Aversions.svelte";

  const tabs = [
    { id: "decisions", label: "Decisions" },
    { id: "preferences", label: "Preferences" },
    { id: "aversions", label: "Aversions" },
  ] as const;

  let activeTab: typeof tabs[number]["id"] = "decisions";
</script>

<div class="explain-layout">
  <section>
    <Simulation explain>
      <DecisionOverlay slot="mat-overlay" />
    </Simulation>
  </section>
  <aside>
    <div class="tabs" role="tablist">
      {#each tabs as tab}
        <button
          role="tab"
          aria-selected={activeTab === tab.id}
          class:active={activeTab === tab.id}
          on:click={() => activeTab = tab.id}
        >
          {tab.label}
        </button>
      {/each}
    </div>
    <div class="panel" role="tabpanel">
      {#if activeTab === "decisions"}
        <DecisionDetails />
      {:else if activeTab === "preferences"}
        <Preferences />
      {:else}
        <Aversions />
      {/if}
    </div>
  </aside>
</div>

<style>
  .explain-layout {
    display: flex;
    gap: 15px;
    flex: 1;
  }
  section {
    height: 100svh;
    width: calc(100svw - 335px);
    position: relative;
    display: flex;
    flex-direction: column;
    gap: 15px;
    flex: 1;
    min-width: 0;
  }
  aside {
    background-color: #49243E;
    width: 320px;
    padding: 15px;
    border-top-left-radius: 15px;
    border-bottom-left-radius: 15px;
    display: flex;
    flex-direction: column;
    gap: 12px;
    max-height: 100svh;
  }
  .tabs {
    display: flex;
    gap: 4px;
    border-bottom: 2px solid #fff2;
  }
  .tabs button {
    flex: 1;
    min-width: 0;
    padding: 4px 6px;
    font-size: 1.05rem;
    border: none;
    border-radius: 8px 8px 0 0;
    opacity: 0.65;
  }
  .tabs button.active {
    opacity: 1;
    background: #fff1;
    box-shadow: inset 0 -3px 0 #BB8493;
  }
  .panel {
    overflow-y: auto;
    flex: 1;
    min-height: 0;
  }
  @media (max-width: 1000px) {
    .explain-layout {
      flex-direction: column;
      gap: 0;
    }
    aside {
      width: 100%;
      border-radius: 0;
      max-height: none;
    }
    section {
      width: 100%;
    }
  }
</style>
