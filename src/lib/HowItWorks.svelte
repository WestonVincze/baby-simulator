<script lang="ts">
  import { APPROACH_INERTIA, APPROACH_WEIGHT, NEUTRAL_APPEAL, PLAY_WEIGHT } from "$ai/Reasoner";
  import { DROP_COOLDOWN } from "$ai/toyAppeal";

  const pct = (value: number) => `${Math.round(value * 100)}%`;

  // example scores for the "scoring options" diagram
  const exampleOptions = [
    { label: "Crawl toward the ball", score: 0.42, note: `very appealing and close; ×${APPROACH_WEIGHT} for crawling`, chosen: true },
    { label: "Pick up the ducky", score: 0.31, note: "within reach, but only a little fun" },
    { label: "Crawl toward the teddy", score: 0.12, note: "appealing, but on the far side of the mat" },
    { label: "Sit and wait", score: 0, note: "fallback: only if everything else scores 0", fallback: true },
  ];
  const BAR_X = 440;
  const BAR_WIDTH = 150;
</script>

<div class="guide">
  <p class="lead">
    Baby's brain is built with <a href="https://github.com/WestonVincze/utility-ai" target="_blank" rel="noopener noreferrer">utilitAI</a>,
    a small utility AI library. Instead of following a script, baby looks at everything it <em>could</em> do,
    gives each option a score from 0 to 1, and does whichever scores highest. Ten times a second, it starts over.
  </p>

  <h3>The decision loop</h3>
  <div class="diagram-scroll">
  <svg class="diagram" viewBox="0 0 640 170" role="img" aria-labelledby="loop-title loop-desc">
    <title id="loop-title">The decision loop</title>
    <desc id="loop-desc">What baby sees feeds a list of options, each option is scored, the best one is carried out, and that changes what baby sees next.</desc>
    <defs>
      <marker id="hiw-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
      </marker>
    </defs>

    <g class="node">
      <rect x="4" y="20" width="140" height="84" rx="10" />
      <text x="74" y="46" class="title" text-anchor="middle">What baby sees</text>
      <text x="74" y="66" class="sub" text-anchor="middle">toys on the mat</text>
      <text x="74" y="82" class="sub" text-anchor="middle">what it likes</text>
      <text x="74" y="98" class="sub" text-anchor="middle">what it's tired of</text>
    </g>
    <path d="M146 62 H170" class="arrow" marker-end="url(#hiw-arrow)" />

    <g class="node">
      <rect x="172" y="20" width="140" height="84" rx="10" />
      <text x="242" y="46" class="title" text-anchor="middle">Options</text>
      <text x="242" y="66" class="sub" text-anchor="middle">crawl to a toy</text>
      <text x="242" y="82" class="sub" text-anchor="middle">pick up · play · drop</text>
      <text x="242" y="98" class="sub" text-anchor="middle">sit and wait</text>
    </g>
    <path d="M314 62 H338" class="arrow" marker-end="url(#hiw-arrow)" />

    <g class="node">
      <rect x="340" y="20" width="140" height="84" rx="10" />
      <text x="410" y="46" class="title" text-anchor="middle">Score each one</text>
      <text x="410" y="66" class="sub" text-anchor="middle">0 = no way</text>
      <text x="410" y="82" class="sub" text-anchor="middle">1 = can't resist</text>
    </g>
    <path d="M482 62 H506" class="arrow" marker-end="url(#hiw-arrow)" />

    <g class="node best">
      <rect x="508" y="20" width="128" height="84" rx="10" />
      <text x="572" y="46" class="title" text-anchor="middle">Do the best</text>
      <text x="572" y="66" class="sub" text-anchor="middle">highest score</text>
      <text x="572" y="82" class="sub" text-anchor="middle">wins</text>
    </g>

    <path d="M572 106 V140 H74 V108" class="arrow dashed" marker-end="url(#hiw-arrow)" />
    <text x="323" y="134" class="sub" text-anchor="middle">the world changes, so 0.1 seconds later baby decides again</text>
  </svg>
  </div>

  <p>
    In utilitAI terms, each option is an <strong>appraisal</strong> and each thing it takes into account is a
    <strong>consideration</strong>. Some appraisals have <strong>targets</strong>: "crawl toward a toy" is scored
    once for every toy on the mat, so baby can compare them.
  </p>

  <h3>Scoring the options</h3>
  <p>
    A consideration turns one fact into a 0–1 score, like "how appealing is this toy?" or "how close is it?".
    An option's considerations are multiplied together, so if any one of them is close to 0, the whole option is too.
    A far-away toy can lose to a slightly less fun one that's right there.
  </p>
  <div class="diagram-scroll">
  <svg class="diagram" viewBox="0 0 640 {40 + exampleOptions.length * 44}" role="img" aria-labelledby="score-title">
    <title id="score-title">Example scores for four options, with crawling toward the ball winning</title>
    {#each exampleOptions as option, i}
      {@const y = 20 + i * 44}
      <g class:chosen={option.chosen} class="option">
        <text x="0" y={y + 12} class="title">{option.chosen ? "✓ " : ""}{option.label}</text>
        <text x="0" y={y + 28} class="sub">{option.note}</text>
        <rect x={BAR_X} y={y} width={BAR_WIDTH} height="16" rx="8" class="track" />
        {#if option.fallback}
          <text x={BAR_X + BAR_WIDTH / 2} y={y + 12} class="sub" text-anchor="middle">fallback</text>
        {:else}
          <rect x={BAR_X} y={y} width={BAR_WIDTH * option.score / exampleOptions[0].score} height="16" rx="8" class="fill" />
          <text x="636" y={y + 12} class="title" text-anchor="end">{option.score.toFixed(2)}</text>
        {/if}
      </g>
    {/each}
  </svg>
  </div>

  <p>A few utilitAI settings shape baby's habits:</p>
  <ul class="facts">
    <li><strong>Weights</strong>: crawling counts ×{APPROACH_WEIGHT}, so grabbing a toy within reach beats crawling to an equally good one. Keeping a toy counts ×{PLAY_WEIGHT}.</li>
    <li><strong>Inertia</strong>: the toy baby is already crawling toward gets +{pct(APPROACH_INERTIA)}, so baby doesn't keep changing its mind between two similar toys.</li>
    <li><strong>Priority tiers</strong>: "sit and wait" sits in a lower tier, so baby only does it when every other option scores 0.</li>
  </ul>

  <h3>What makes a toy appealing</h3>
  <p>
    Every option comes back to one question: <em>how much would baby enjoy this toy right now?</em>
    That's the toy's <strong>appeal</strong>, built from three things.
  </p>
  <div class="diagram-scroll">
  <svg class="diagram" viewBox="0 0 640 210" role="img" aria-labelledby="appeal-title appeal-desc">
    <title id="appeal-title">How a toy's appeal is worked out</title>
    <desc id="appeal-desc">How tired baby is of the toy's traits sets the base enjoyment, traits baby likes boost it, and the toy's freshness scales it. Above 50% appeal the toy lowers boredom; below 50% it makes baby more bored.</desc>

    <g class="node">
      <rect x="4" y="8" width="190" height="50" rx="10" />
      <text x="99" y="29" class="title" text-anchor="middle">Not tired of it</text>
      <text x="99" y="46" class="sub" text-anchor="middle">shapes, colours, sounds…</text>
    </g>
    <g class="node">
      <rect x="4" y="68" width="190" height="50" rx="10" />
      <text x="99" y="89" class="title" text-anchor="middle">Likes its traits</text>
      <text x="99" y="106" class="sub" text-anchor="middle">liked traits are up to 2× as fun</text>
    </g>
    <g class="node">
      <rect x="4" y="128" width="190" height="50" rx="10" />
      <text x="99" y="149" class="title" text-anchor="middle">Freshness</text>
      <text x="99" y="166" class="sub" text-anchor="middle">fades out of the toy box</text>
    </g>
    <path d="M196 33 C230 33 230 93 262 93" class="arrow" />
    <path d="M196 93 H262" class="arrow" />
    <path d="M196 153 C230 153 230 93 262 93" class="arrow" marker-end="url(#hiw-arrow)" />

    <g class="node best">
      <rect x="264" y="68" width="100" height="50" rx="10" />
      <text x="314" y="98" class="title" text-anchor="middle">Appeal</text>
    </g>
    <path d="M366 93 H392" class="arrow" marker-end="url(#hiw-arrow)" />

    <rect x="394" y="78" width="242" height="30" rx="15" class="scale-bad" />
    <rect x="515" y="78" width="121" height="30" rx="15" class="scale-good" />
    <rect x="515" y="78" width="15" height="30" class="scale-good" />
    <line x1="515" y1="70" x2="515" y2="116" class="neutral" />
    <text x="515" y="64" class="sub" text-anchor="middle">{pct(NEUTRAL_APPEAL)}: neither</text>
    <text x="454" y="98" class="sub dark" text-anchor="middle">more bored</text>
    <text x="576" y="98" class="sub dark" text-anchor="middle">having fun</text>
    <text x="454" y="134" class="sub" text-anchor="middle">baby drops it, or</text>
    <text x="454" y="148" class="sub" text-anchor="middle">won't go for it</text>
    <text x="576" y="134" class="sub" text-anchor="middle">lowers boredom</text>
    <text x="576" y="148" class="sub" text-anchor="middle">while baby plays</text>
  </svg>
  </div>

  <ul class="facts">
    <li>While baby plays with a toy it gets <strong>tired of the toy's traits</strong>, which wear off again while it plays with something else. Traits most toys share, like smoothness or symmetry, wear out more slowly.</li>
    <li>Baby keeps playing until the toy stops being fun, then drops it and ignores it for {DROP_COOLDOWN / 1000} seconds.</li>
    <li>Holding nothing, including crawling to a toy, slowly makes baby more bored.</li>
  </ul>

  <p class="cta">Want to watch it think? Play in <strong>Explain mode</strong> to see every decision, score and toy appeal live.</p>
</div>

<style>
  .guide {
    line-height: 1.5;
  }
  .guide p {
    margin-bottom: 0.75rem;
  }
  a {
    color: #f0b8c8;
    text-decoration: underline;
  }
  h3 {
    margin: 1.25rem 0 0.5rem;
    font-size: 1.4rem;
  }
  .diagram {
    width: 100%;
    display: block;
    margin: 0.5rem 0 1rem;
    color: #f3dbe3;
  }
  /* on phones, keep the diagrams readable and let them scroll sideways instead of shrinking */
  @media (max-width: 640px) {
    .diagram {
      width: 600px;
      max-width: none;
    }
    .diagram-scroll {
      overflow-x: auto;
      margin: 0 -20px;
      padding: 0 20px;
    }
  }
  .diagram text {
    fill: currentColor;
  }
  .diagram .title {
    font-size: 14px;
    font-weight: 600;
  }
  .diagram .sub {
    font-size: 12.5px;
    opacity: 0.85;
  }
  .diagram .sub.dark {
    fill: #2a1424;
    opacity: 1;
    font-weight: 600;
  }
  .node rect {
    fill: #704264;
    stroke: #BB8493;
    stroke-width: 1;
  }
  .node.best rect {
    fill: #BB8493;
  }
  .node.best text {
    fill: #2a1424;
    opacity: 1;
  }
  .arrow {
    stroke: currentColor;
    stroke-width: 1.5;
    fill: none;
    opacity: 0.8;
  }
  .arrow.dashed {
    stroke-dasharray: 5 4;
  }
  .option {
    opacity: 0.7;
  }
  .option.chosen {
    opacity: 1;
  }
  .option .track {
    fill: #0005;
  }
  .option .fill {
    fill: slateblue;
  }
  .option.chosen .fill {
    fill: #BB8493;
  }
  .scale-bad {
    fill: #8f8ab8;
  }
  .scale-good {
    fill: #9fd6a0;
  }
  .neutral {
    stroke: #fff;
    stroke-width: 2;
  }
  .facts {
    padding-left: 1.2rem;
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 0.75rem;
  }
  .cta {
    background: #0003;
    border-radius: 8px;
    padding: 10px 12px;
  }
</style>
