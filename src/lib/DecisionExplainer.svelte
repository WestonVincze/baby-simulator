<script lang="ts">
  import { onDestroy } from "svelte";
  import { get } from "svelte/store";
  import { brainReasoner } from "$ai/Reasoner";
  import { explainDecision, type DecisionExplanation } from "$ai/explainDecision";
  import { contextStore } from "$stores";
  import ToyIcon from "$icons/ToyIcon.svelte";
  import ProgressBar from "./ProgressBar.svelte";
  import InfoTooltip from "./InfoTooltip.svelte";

  // decisions happen every 100ms; refreshing the text slower keeps it readable
  const REFRESH_INTERVAL = 300;
  const MAX_RECENT = 6;

  let explanation: DecisionExplanation | null = null;
  let lastRefresh = 0;
  let lastAppraisal = "";
  // quick actions (pick up, drop) only last one tick, so keep a short timeline of what happened
  let recent: { headline: string, at: number }[] = [];
  let clock = performance.now();
  const ticker = setInterval(() => clock = performance.now(), 1000);

  const stopListening = brainReasoner.onDecision(decision => {
    const now = performance.now();
    // always refresh straight away when baby switches to a different kind of action
    if (decision.appraisalId === lastAppraisal && now - lastRefresh < REFRESH_INTERVAL) return;
    lastRefresh = now;
    lastAppraisal = decision.appraisalId;

    const context = get(contextStore);
    explanation = explainDecision(decision, brainReasoner.evaluate(context), context);

    if (recent[0]?.headline !== explanation.headline) {
      recent = [{ headline: explanation.headline, at: now }, ...recent].slice(0, MAX_RECENT);
    }
  });

  onDestroy(() => {
    stopListening();
    clearInterval(ticker);
  });

  const ago = (at: number) => {
    const seconds = Math.max(0, Math.round((clock - at) / 1000));
    return seconds === 0 ? "now" : `${seconds}s ago`;
  };

  $: maxScore = Math.max(0.0001, ...(explanation?.options.map(option => option.score) ?? []));
  const percent = (value: number) => `${Math.round(Math.max(0, value) * 100)}%`;
</script>

<div class="explainer">
  <h2>
    What's baby thinking?
    <InfoTooltip text="Several times a second baby gives every option a score, based on how appealing the toys are. Baby always does the option with the highest score." />
  </h2>

  {#if explanation}
    <div class="decision">
      <p class="headline">{explanation.headline}</p>
      <p class="reason">{explanation.reason}</p>
    </div>

    {#if recent.length > 1}
      <h3>
        Recent decisions
        <InfoTooltip text="Picking up and dropping toys only take a moment, so here's what baby has been doing lately (newest first)." />
      </h3>
      <ol class="recent">
        {#each recent.slice(1) as entry (entry.at)}
          <li><span>{entry.headline}</span><span class="when">{ago(entry.at)}</span></li>
        {/each}
      </ol>
    {/if}

    <h3>
      Options considered
      <InfoTooltip text="Each option gets a score. The highest score wins. Bars are relative to the best option." />
    </h3>
    <ul class="options">
      {#each explanation.options as option (option.label)}
        <li class:chosen={option.chosen}>
          <span class="label">{option.chosen ? "✓ " : ""}{option.label}</span>
          {#if option.fallback}
            <span class="score fallback">fallback</span>
          {:else}
            <span class="bar"><ProgressBar min={option.score} max={maxScore} color={option.chosen ? "#BB8493" : "slateblue"} /></span>
            <span class="score">{option.score.toFixed(2)}</span>
          {/if}
        </li>
      {/each}
    </ul>

    <h3>
      Toy appeal
      <InfoTooltip text="How much baby wants each toy: the average of how much baby likes it, how fresh it feels (not bored of it yet), and how exciting it is (it just moved or made a sound)." />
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
            <span title="Drops as baby gets bored of the toy's shapes, colours and sounds">fresh {percent(toy.appeal.freshness)}</span>
            <span title="Boost from the toy recently moving or making a sound">exciting {percent(toy.appeal.excitement)}</span>
          </div>
        </li>
      {/each}
    </ul>
  {:else}
    <p class="empty">Waiting for baby's first decision…</p>
  {/if}
</div>

<style>
  .explainer {
    text-align: left;
    font-size: 0.9rem;
  }
  h2, h3 {
    display: flex;
    align-items: center;
    gap: 5px;
  }
  h3 {
    margin-top: 12px;
    font-size: 1.1rem;
  }
  ul {
    list-style: none;
  }
  .decision {
    background-color: #0003;
    border-left: 4px solid #BB8493;
    border-radius: 6px;
    padding: 8px 10px;
    margin-top: 6px;
  }
  .headline {
    font-weight: 700;
    font-size: 1rem;
  }
  .reason {
    opacity: 0.85;
    line-height: 1.35;
    margin-top: 4px;
  }
  .options li, .toy-row {
    display: grid;
    grid-template-columns: 1fr 60px 38px;
    align-items: center;
    gap: 6px;
    padding: 2px 0;
  }
  .options li {
    opacity: 0.7;
  }
  .options li.chosen {
    opacity: 1;
    font-weight: 700;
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
    font-size: 0.75rem;
    opacity: 0.7;
    padding-left: 34px;
  }
  .recent li {
    display: flex;
    justify-content: space-between;
    gap: 6px;
    opacity: 0.75;
    font-size: 0.8rem;
  }
  .recent .when {
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
  .empty {
    font-style: italic;
    opacity: 0.8;
  }
</style>
