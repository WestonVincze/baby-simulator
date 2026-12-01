<script lang="ts">
  import { startGame } from "$stores";
  import Modal from "$lib/Modal.svelte";
  import HowToPlay from "$lib/HowToPlay.svelte";
  import HowItWorks from "$lib/HowItWorks.svelte";

  let showHowItWorks = false;
  let showHowToPlay = false;

  const stars = Array.from({ length: 50 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    top: Math.random() * 100,
    size: 1.5 + Math.random() * 2.5,
    delay: Math.random() * 4,
    duration: 1.5 + Math.random() * 3,
  }));
</script>

<div class="main-menu">
  <div class="stars">
    {#each stars as star}
      <span
        class="star"
        style="left: {star.left}%; top: {star.top}%; width: {star.size}px; height: {star.size}px; animation-delay: {star.delay}s; animation-duration: {star.duration}s;"
      ></span>
    {/each}
  </div>
  <header>
    <h1>
      <span class="xl">Baby</span>
      <span class="md">Simulator</span>
    </h1>
    <div class="img-container">
      <img
        class="baby-img"
        draggable="false"
        src="sitting-baby.png"
        alt="Sitting baby"
      />
      <img
        class="rug-img"
        draggable="false"
        src="rug.svg"
        alt="Circular rug"
      />
    </div>
  </header>

  <div class="button-group">
    <button on:click={() => startGame(false)}>Simulation Mode</button>
    <button on:click={() => startGame(true)}>Explain Mode</button>
    <button on:click={() => showHowToPlay = true}>How To Play</button>
    <button on:click={() => showHowItWorks = true}>How It Works</button>
  </div>

  {#if showHowToPlay}
    <Modal wide title="How to Play" onClose={() => showHowToPlay = false }>
      <HowToPlay />
    </Modal>
  {/if}

  {#if showHowItWorks}
    <Modal wide title="How it Works" onClose={() => showHowItWorks = false }>
      <HowItWorks />
    </Modal>
  {/if}

  <footer class="credit">
    Made by <a href="https://www.westonvincze.com" target="_blank" rel="noopener noreferrer">Weston Vincze</a>
  </footer>
</div>

<style>
  .main-menu {
    font-family: 'Mountains of Christmas', Inter, Helvetica;
    position: relative;
    width: 100svw;
    height: 100svh;
    padding: 35px 15px;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 100px;
    background: #502f47;
    background: radial-gradient(circle, rgba(112, 66, 100, 1) 20%, rgba(64, 38, 57, 1) 100%);
    overflow: hidden;
  }
  .stars {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .star {
    position: absolute;
    border-radius: 50%;
    background: #fff;
    opacity: 0;
    animation: twinkle ease-in-out infinite alternate;
  }
  @keyframes twinkle {
    0% { opacity: 0; transform: scale(0.5); }
    50% { opacity: 0.8; }
    100% { opacity: 0; transform: scale(1.2); }
  }
  header {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  .img-container {
    position: relative;
  }
  .img-container::before {
    content: "";
    position: absolute;
    bottom: 0;
    left: 0;
    width: 100%;
    height: 25%;
    border-radius: 50%;
    background-color: rgba(50, 50, 50, 0.3);
    filter: blur(7px);
    z-index: 1;
  }
  .baby-img {
    height: 150px;
    width: 150px; 
    position: relative;
    z-index: 1;
  }
  .rug-img {
    position: absolute;
    top: 85%;
    left: 50%;
    height: 150px;
    width: auto;
    transform: translate(-50%, -50%);
  }
  h1 {
    display: flex;
    flex-direction: column;
    align-items: center;
  }
  h1 .xl {
    font-size: 8rem;
  }
  h1 .md {
    font-size: 3.2rem;
  }
  .button-group {
    justify-content: center;
    width: 550px;
    margin: 0 auto;
    flex-direction: row;
    flex-wrap: wrap;
    z-index: 2;
  }
  button {
    min-width: 200px;
  }
  .credit {
    position: absolute;
    bottom: 14px;
    left: 0;
    right: 0;
    text-align: center;
    font-family: Inter, Helvetica;
    font-size: 0.9rem;
    color: #f3dbe3cc;
    z-index: 2;
  }
  .credit a {
    color: #f3dbe3;
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .credit a:hover {
    color: #fff;
  }
  @media (max-width: 768px) {
    .main-menu {
      position: fixed;
      inset: 0;
      z-index: 100;
      border-radius: 0;
      justify-content: center;
      padding: 25px 15px;
      gap: 50px;
    }
    .button-group {
      width: 100%;
      flex-direction: column;
      align-items: center;
    }
    .baby-img {
      height: 120px;
      width: 120px;
    }
    .rug-img {
      height: 120px;
    }
  }
</style>
