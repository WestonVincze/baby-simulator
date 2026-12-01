<div class="guide">
  <p class="lead">
    Don't let baby cry of boredom! The boredom bar at the top fills up whenever baby isn't having fun.
    If it fills all the way, the game is over.
  </p>

  <h3>Playing</h3>
  <ol class="steps">
    <li>
      <span class="num">1</span>
      <span><strong>Drag toys</strong> from the toy shelf onto the play mat. Baby decides for itself which toy to crawl to, pick up and play with.</span>
    </li>
    <li>
      <span class="num">2</span>
      <span><strong>Click a toy on the shelf</strong> to see its stats: its shapes, colours, sounds and other traits, how fresh it is, and how baby feels about it.</span>
    </li>
    <li>
      <span class="num">3</span>
      <span><strong>Tap a toy on the mat</strong> to make it squeak or rattle. Playing with a toy, or moving it around, freshens it up a little.</span>
    </li>
    <li>
      <span class="num">4</span>
      <span><strong>Rotate your toys.</strong> Baby gets tired of shapes, colours and sounds it plays with a lot, and toys go stale while they're out. Toys put back on the shelf recover their freshness.</span>
    </li>
  </ol>

  <svg class="tip" viewBox="0 0 520 96" role="img" aria-labelledby="tip-title">
    <title id="tip-title">Toys go stale on the mat and recover on the shelf</title>
    <rect x="6" y="18" width="150" height="60" rx="10" class="mat" />
    <text x="81" y="12" class="label" text-anchor="middle">on the play mat</text>
    <circle cx="81" cy="42" r="16" class="toy" />
    <rect x="51" y="64" width="60" height="6" rx="3" class="bar-track" />
    <rect x="51" y="64" width="18" height="6" rx="3" class="bar stale" />
    <text x="81" y="92" class="caption" text-anchor="middle">freshness fades</text>

    <path d="M170 38 H340" class="arrow" marker-end="url(#htp-arrow)" />
    <text x="255" y="30" class="caption" text-anchor="middle">put it back on the shelf</text>
    <path d="M340 62 H170" class="arrow dim" marker-end="url(#htp-arrow)" />
    <text x="255" y="80" class="caption" text-anchor="middle">bring it out again later</text>

    <rect x="364" y="18" width="150" height="60" rx="10" class="shelf" />
    <text x="439" y="12" class="label" text-anchor="middle">on the toy shelf</text>
    <circle cx="439" cy="42" r="16" class="toy" />
    <rect x="409" y="64" width="60" height="6" rx="3" class="bar-track" />
    <rect x="409" y="64" width="54" height="6" rx="3" class="bar" />
    <text x="439" y="92" class="caption" text-anchor="middle">freshness recovers</text>
    <defs>
      <marker id="htp-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill="currentColor" />
      </marker>
    </defs>
  </svg>

  <h3>Modes</h3>
  <div class="modes">
    <div class="mode">
      <h4>Simulation mode</h4>
      <p>The decision making stays behind the scenes. Learn what baby likes through trial and error, and keep baby entertained for as long as you can.</p>
    </div>
    <div class="mode">
      <h4>Explain mode</h4>
      <p>Shows all the decision making data: what baby is doing and why, every option it's weighing up and its score, how appealing each toy is, and what baby likes and is tired of.</p>
    </div>
  </div>

  <h3>Controls</h3>
  <div class="keybinds">
    <div><span class="keybind">esc</span> pause menu</div>
    <div><span class="keybind">⏯</span> pause / play (next to the boredom bar)</div>
    <div><span class="keybind">`</span> toggle debug info</div>
  </div>
</div>

<style>
  .guide {
    line-height: 1.5;
  }
  .lead {
    margin-bottom: 0.5rem;
  }
  h3 {
    margin: 1.25rem 0 0.5rem;
    font-size: 1.4rem;
  }
  h4 {
    font-size: 1.05rem;
    margin-bottom: 0.25rem;
  }
  .steps {
    list-style: none;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .steps li {
    display: flex;
    gap: 12px;
    align-items: flex-start;
  }
  .num {
    flex-shrink: 0;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: #BB8493;
    color: #2a1424;
    font-weight: 700;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .tip {
    width: 100%;
    max-width: 520px;
    display: block;
    margin: 1rem auto 0;
    color: #f3dbe3;
  }
  .tip .label, .tip .caption {
    fill: currentColor;
    font-size: 13px;
  }
  .tip .caption {
    opacity: 0.75;
  }
  .tip .mat {
    fill: #704264;
  }
  .tip .shelf {
    fill: #8a5a73;
  }
  .tip .toy {
    fill: #BB8493;
  }
  .tip .bar-track {
    fill: #0005;
  }
  .tip .bar {
    fill: #4caf50;
  }
  .tip .bar.stale {
    fill: #c9a24a;
  }
  .tip .arrow {
    stroke: currentColor;
    stroke-width: 1.5;
    fill: none;
  }
  .tip .arrow.dim {
    opacity: 0.5;
  }
  .modes {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 12px;
  }
  .mode {
    background: #0003;
    border-radius: 8px;
    padding: 10px 12px;
  }
  .keybinds {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .keybind {
    display: inline-block;
    min-width: 2.2rem;
    text-align: center;
    background-color: #101010;
    border: 1px solid #222;
    border-radius: 4px;
    padding: 0.1rem 0.5rem;
    margin-right: 0.4rem;
    font-family: monospace;
  }
</style>
