<script lang="ts">
  import { onDestroy } from "svelte";
  import { explanationStore } from "$ai/explanationStore";
  import { percent } from "$ai/explainDecision";
  import ToyIcon from "$icons/ToyIcon.svelte";
  import ProgressBar from "./ProgressBar.svelte";
  import InfoTooltip from "./InfoTooltip.svelte";

  let clock = performance.now();
  const ticker = setInterval(() => clock = performance.now(), 1000);
  onDestroy(() => clearInterval(ticker));

  const ago = (at: number) => {
    const seconds = Math.max(0, Math.round((clock - at) / 1000));
    return seconds === 0 ? "now" : `${seconds}s ago`;
  };

  $: ({ explanation, recent } = $explanationStore);
  $: maxScore = Math.max(0.0001, ...(explanation?.options.map(option => option.score) ?? []));
</script>

<div class="details">
  <p class="intro">
    Several times a second baby gives every option a score and does the one with the highest score.
  </p>

  {#if explanation}
    <h3>
      Options considered
      <InfoTooltip text="Each option gets a score. The highest score wins. Bars are relative to the best option." />
    </h3>
    <ul class="options">
      {#each explanation.options as option (option.label)}
        <li class:chosen={option.chosen}>
          <div class="row">
            <span class="label">{option.chosen ? "✓ " : ""}{option.label}</span>
            {#if option.fallback}
              <span class="score fallback">fallback</span>
            {:else}
              <span class="bar"><ProgressBar min={option.score} max={maxScore} color={option.chosen ? "#BB8493" : "slateblue"} /></span>
              <span class="score">{option.score.toFixed(2)}</span>
            {/if}
          </div>
          {#if option.detail}
            <div class="detail">{option.detail}</div>
          {/if}
        </li>
      {/each}
    </ul>

    {#if recent.length > 1}
      <h3>
        Recent decisions
        <InfoTooltip text="Picking up and dropping toys only take a moment, so here's what baby has been doing lately (newest first)." />
      </h3>
      <ol class="recent">
        {#each recent as entry (entry.at)}
          <li><span>{entry.headline}</span><span class="when">{ago(entry.at)}</span></li>
        {/each}
      </ol>
    {/if}

    <h3>
      Toy appeal
      <InfoTooltip text="How much baby would enjoy each toy right now. 50% and above lowers boredom. Value decreases as baby gets tired of the toy's shapes, colours and sounds, increases for attributes baby likes, and is scaled by how fresh the toy is. Toys lose freshness while out of the toy box; moving or playing with them freshens them up a little." />
    </h3>
    {#if explanation.toys.length === 0}
      <p class="empty">No toys on the play mat yet.</p>
    {/if}
    <ul class="toys">
      {#each explanation.toys as toy (toy.id)}
        <li>
          <div class="toy-row">
            <span class="icon"><ToyIcon name={toy.name} size={28} /></span>
            <span class="label">
              {toy.label}
              {#if toy.held}<em>holding</em>{/if}
            </span>
            {#if toy.appeal.recentlyDropped}
              <span class="dropped">just dropped</span>
            {:else}
              <span class="bar"><ProgressBar min={Math.max(0, toy.appeal.value)} max={1} color="#BB8493" /></span>
              <span class="score">{percent(toy.appeal.value)}</span>
            {/if}
          </div>
          <div class="factors">
            <span title="How well the toy matches baby's preferences">likes {percent(toy.appeal.likes)}</span>
            <span title="Drops as baby gets tired of the toy's shapes, colours and sounds">not tired {percent(toy.appeal.notTired)}</span>
            <span title="Fades while the toy is out of the box. The cap recovers while it rests in the toy box">fresh {percent(toy.appeal.freshness)} / {percent(toy.maxFreshness)}</span>
          </div>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="empty">Waiting for baby's first decision…</p>
  {/if}
</div>

<style>
  .details {
    text-align: left;
    font-size: 0.9rem;
  }
  .intro {
    opacity: 0.8;
    line-height: 1.35;
  }
  h3 {
    display: flex;
    align-items: center;
    gap: 5px;
    margin-top: 14px;
    font-size: 1.1rem;
  }
  ul, ol {
    list-style: none;
  }
  .row, .toy-row {
    display: grid;
    grid-template-columns: 1fr 60px 38px;
    align-items: center;
    gap: 6px;
  }
  .options li {
    padding: 3px 0;
    opacity: 0.7;
  }
  .options li.chosen {
    opacity: 1;
  }
  .options li.chosen .label {
    font-weight: 700;
  }
  .detail {
    font-size: 0.75rem;
    opacity: 0.8;
  }
  .score {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .fallback, .dropped {
    grid-column: span 2;
    text-align: right;
    font-style: italic;
    opacity: 0.8;
  }
  .recent li {
    display: flex;
    justify-content: space-between;
    gap: 6px;
    opacity: 0.75;
    font-size: 0.8rem;
  }
  .recent li:first-child {
    opacity: 1;
  }
  .recent .when {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .toys li {
    padding: 4px 0;
    border-bottom: 1px solid #fff1;
  }
  .toy-row {
    grid-template-columns: 28px 1fr 60px 38px;
  }
  .icon {
    display: flex;
    width: 28px;
    height: 28px;
  }
  .toy-row em {
    font-size: 0.75rem;
    opacity: 0.8;
    margin-left: 4px;
  }
  .factors {
    display: flex;
    justify-content: space-between;
    gap: 6px;
    font-size: 0.75rem;
    opacity: 0.7;
    padding-left: 34px;
  }
  .empty {
    font-style: italic;
    opacity: 0.8;
  }
</style>
