<script lang="ts">
  import Toy from "./Toy.svelte";
  import { babyStore, toyStore } from "$stores";

  $: currentToy = $toyStore.filter(toy => toy.loc === "Baby")[0] ?? null;
  $: babyStore.setCurrentToy(currentToy);
</script>


<div
  class="baby-container"
  style="left: {$babyStore.position.x - 75}px; top: {$babyStore.position.y - 75}px"
>
  <img
    class="baby"
    draggable="false"
    src="sitting-baby.png"
    alt="Sitting baby"
  />

  {#if currentToy}
    <div class="current-toy">
      <Toy toy={currentToy} />
    </div>
  {/if}
</div>

<style>
  .baby-container {
    display: flex;
    position: absolute;
    height: 150px;
    width: 150px;
  }
  .baby {
    width: 150px;
    pointer-events: none;
    z-index: 3;
  }
  .current-toy {
    z-index: 4;
    position: absolute;
    top: 85%;
    left: 50%;
    transform: translateX(-50%);
  }
</style>
