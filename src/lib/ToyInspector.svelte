<script lang="ts">
  import { babyStore, inspectedToyId, toyStore } from "$stores";
  import { getToyAppeal } from "$ai/toyAppeal";
  import { percent, toyLabel } from "$ai/explainDecision";
  import type { AttributeCategory, ToyAttribute } from "$types";
  import ToyIcon from "$icons/ToyIcon.svelte";
  import Modal from "./Modal.svelte";
  import ProgressBar from "./ProgressBar.svelte";

  const CATEGORY_ORDER: AttributeCategory[] = ["Shape", "Color", "Pattern", "Sound", "Other"];

  $: toy = $toyStore.find(toy => toy.id === $inspectedToyId);
  $: appeal = toy ? getToyAppeal($babyStore, toy, performance.now()) : null;

  $: attributesByCategory = toy
    ? CATEGORY_ORDER
      .map(category => ({
        category,
        attributes: Object.entries(toy.data.attributes)
          .filter(([, attribute]) => attribute?.category === category && attribute.value > 0)
          .map(([name, attribute]) => ({
            name: name as ToyAttribute,
            value: attribute!.value,
            liked: ($babyStore.preferences[name as ToyAttribute]?.value ?? 0) > 0,
            tired: $babyStore.aversions[name as ToyAttribute]?.value ?? 0,
          })),
      }))
      .filter(group => group.attributes.length > 0)
    : [];

  const close = () => inspectedToyId.set(null);
</script>

{#if toy && appeal}
  <Modal title={toyLabel(toy)} onClose={close}>
    <div class="inspector">
      <div class="summary">
        <span class="icon"><ToyIcon name={toy.data.name} size={72} /></span>
        <div class="stats">
          <div class="stat">
            <span>Freshness</span>
            <span class="bar"><ProgressBar min={toy.freshness} max={1} color="#BB8493" /></span>
            <span class="score">{percent(toy.freshness)}</span>
          </div>
          <div class="stat">
            <span>Max freshness</span>
            <span class="bar"><ProgressBar min={toy.maxFreshness} max={1} color="slateblue" /></span>
            <span class="score">{percent(toy.maxFreshness)}</span>
          </div>
          <p class="hint">
            {toy.loc === "ToyBox"
              ? "Resting in the toy box: max freshness is recovering."
              : "Out of the toy box: freshness and its max are fading. Moving or playing with it freshens it up."}
          </p>
        </div>
      </div>

      <h3>How baby feels about it</h3>
      <div class="feelings">
        <span>likes <strong>{percent(appeal.likes)}</strong></span>
        <span>not tired <strong>{percent(appeal.notTired)}</strong></span>
        <span>fresh <strong>{percent(appeal.freshness)}</strong></span>
        <span>appeal <strong>{percent(appeal.value)}</strong></span>
      </div>

      <h3>Attributes</h3>
      <div class="attributes">
        {#each attributesByCategory as { category, attributes }}
          <div class="group">
            <h4>{category}</h4>
            {#each attributes as attribute}
              <div class="stat">
                <span>
                  {attribute.name}
                  {#if attribute.liked}<em class="liked">liked</em>{/if}
                  {#if attribute.tired > 0}<em class="tired" title="How tired baby is of this attribute">tired {percent(attribute.tired)}</em>{/if}
                </span>
                <span class="bar"><ProgressBar min={attribute.value} max={1} /></span>
                <span class="score">{percent(attribute.value)}</span>
              </div>
            {/each}
          </div>
        {/each}
      </div>
    </div>
  </Modal>
{/if}

<style>
  .inspector {
    font-size: 0.9rem;
    max-height: 70svh;
    overflow-y: auto;
    overflow-x: hidden;
  }
  .summary {
    display: flex;
    gap: 20px;
    align-items: center;
  }
  .icon {
    display: flex;
    flex-shrink: 0;
  }
  .stats {
    flex: 1;
    min-width: 0;
  }
  .stat {
    display: grid;
    grid-template-columns: minmax(0, 1fr) 70px 40px;
    align-items: center;
    gap: 8px;
    padding: 2px 0;
  }
  .score {
    text-align: right;
    font-variant-numeric: tabular-nums;
  }
  .hint {
    font-size: 0.8rem;
    opacity: 0.75;
    margin-top: 4px;
  }
  h3 {
    margin: 16px 0 6px;
    font-size: 1.15rem;
  }
  h4 {
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    opacity: 0.6;
    margin-top: 6px;
  }
  .feelings {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
  }
  em {
    font-size: 0.7rem;
    font-style: normal;
    border-radius: 6px;
    padding: 0 5px;
    margin-left: 4px;
  }
  .liked {
    background: #BB849355;
  }
  .tired {
    background: #ff634755;
  }
  .attributes {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(220px, 100%), 1fr));
    gap: 0 24px;
  }
</style>
