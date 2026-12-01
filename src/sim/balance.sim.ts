/**
 * Headless balance simulation: plays the full game loop (reasoner, actions, stores, freshness and
 * boredom) with a fake clock, for a few kinds of player, and prints how long each survives.
 *
 * Run with `npm run sim:balance`. To try other rates without editing BOREDOM_TUNING, pass candidates as JSON:
 *   $env:CANDIDATES='{"slower relief":{"boredomReliefRate":0.02}}'; npm run sim:balance
 * Set TRACE to a player name (e.g. "active") to print a boredom timeline for that player's first game.
 */
import { test } from "vitest";
import { get } from "svelte/store";

// --- browser stand-ins: a fake clock and animation frames we flush ourselves
let simTime = 0;
let frames = new Map<number, FrameRequestCallback>();
let nextFrame = 1;
const globals = globalThis as Record<string, unknown>;
globals.window = { location: { search: "?endless=true" } };
globals.requestAnimationFrame = (cb: FrameRequestCallback) => { const id = nextFrame++; frames.set(id, cb); return id; };
globals.cancelAnimationFrame = (id: number) => { frames.delete(id); };
Object.defineProperty(performance, "now", { value: () => simTime, configurable: true });

const TICK_SECONDS = 0.1;
const FRAMES_PER_TICK = 6;
const GAME_LIMIT_SECONDS = 300;
const SWAP_EVERY_MS = 8000;
const SEEDS = [1, 2, 3, 4, 5].map(n => n * 7919);
const MAT = { width: 800, height: 500 };

/**
 * - none: never puts a toy out
 * - passive: puts 3 toys out at the start, then does nothing
 * - active: every 8s swaps the least appealing toy on the mat for the freshest toy in the box, dropped anywhere
 * - skilled: the same, but drops the new toy next to baby
 */
const PLAYERS = ["none", "passive", "active", "skilled"] as const;
type Player = typeof PLAYERS[number];

test("game balance", async () => {
  const { babyStore, toyStore, gridStore, contextStore, playMatStore } = await import("$stores");
  const { BOREDOM_TUNING } = await import("$stores/BabyStore");
  const { Reasoner } = await import("utilitai");
  const { brainReasoner } = await import("$ai/Reasoner");
  const { ActionSystem } = await import("$ai/Actions/ActionSystem");
  const { toyLabel } = await import("$ai/explainDecision");
  const { Toys } = await import("$data/Toys");

  const playGame = (player: Player, seed: number) => {
    let state = seed;
    const random = () => (state = (state * 16807) % 2147483647) / 2147483647;
    const realRandom = Math.random;
    Math.random = random; // the game's own randomness (preferences, drop positions) becomes repeatable

    simTime = 0;
    frames = new Map();
    // a fresh reasoner per game so decision history doesn't leak between games
    const reasoner = new Reasoner(brainReasoner.getAppraisals(), { now: () => simTime, random });
    babyStore.resetBabyStore();
    toyStore.resetToys();
    gridStore.resetGrid();
    playMatStore.setDimensions(MAT.width, MAT.height); // centres the baby, like the PlayMat's ResizeObserver
    babyStore.initializePreferences(3);
    Toys.forEach(data => toyStore.addToy({ loc: "ToyBox", data, position: { x: 0, y: 0 } }));

    const placeAnywhere = (id: string) =>
      toyStore.moveToy(id, "PlayMat", 60 + random() * (MAT.width - 120), 60 + random() * (MAT.height - 120));
    const placeNearBaby = (id: string) => {
      const { x, y } = get(babyStore).position;
      toyStore.moveToy(id, "PlayMat", x + (random() - 0.5) * 120, y + (random() - 0.5) * 120);
    };

    if (player !== "none") get(toyStore).slice(0, 3).forEach(toy => placeAnywhere(toy.id));

    let boredomTotal = 0, ticks = 0, holdingTicks = 0, lastSwap = 0;
    while (simTime / 1000 < GAME_LIMIT_SECONDS) {
      simTime += TICK_SECONDS * 1000;
      for (let i = 0; i < FRAMES_PER_TICK; i++) {
        const due = [...frames.values()];
        frames = new Map();
        due.forEach(cb => cb(simTime));
      }

      // the same steps as the game loop in Game.svelte
      toyStore.updateFreshness(TICK_SECONDS);
      babyStore.updateStats(TICK_SECONDS);
      const context = get(contextStore);
      const decision = reasoner.decide(context);
      if (decision) ActionSystem.executeAction(decision);

      if ((player === "active" || player === "skilled") && simTime - lastSwap >= SWAP_EVERY_MS) {
        lastSwap = simTime;
        const toys = get(toyStore);
        const dullest = toys
          .filter(toy => toy.loc === "PlayMat")
          .sort((a, b) => (context.toyValue[a.id] ?? 0) - (context.toyValue[b.id] ?? 0))[0];
        const freshest = toys.filter(toy => toy.loc === "ToyBox").sort((a, b) => b.maxFreshness - a.maxFreshness)[0];
        if (dullest && freshest) {
          toyStore.moveToy(dullest.id, "ToyBox", 0, 0);
          (player === "skilled" ? placeNearBaby : placeAnywhere)(freshest.id);
        }
      }

      const baby = get(babyStore);
      ticks++;
      boredomTotal += baby.boredom;
      if (baby.currentToy) holdingTicks++;

      if (process.env.TRACE === player && seed === SEEDS[0] && ticks % 50 === 0) {
        const appeal = Object.fromEntries(Object.entries(context.toyAppeal).map(([id, a]) =>
          [toyLabel(context.toys.find(toy => toy.id === id)), Math.round(a.value * 100)]));
        console.log(`${simTime / 1000}s  boredom ${Math.round(baby.boredom * 100)}%  ${decision?.appraisalId}  appeal ${JSON.stringify(appeal)}`);
      }
      if (baby.boredom >= 1) break;
    }

    Math.random = realRandom;
    return {
      survived: Math.round(simTime / 1000),
      averageBoredom: boredomTotal / ticks,
      holding: holdingTicks / ticks,
    };
  };

  const defaults = { ...BOREDOM_TUNING };
  const candidates: Record<string, Partial<typeof BOREDOM_TUNING>> = {
    current: {},
    ...JSON.parse(process.env.CANDIDATES ?? "{}"),
  };

  const rows: Record<string, Record<string, string>> = {};
  for (const [name, overrides] of Object.entries(candidates)) {
    Object.assign(BOREDOM_TUNING, defaults, overrides);
    for (const player of PLAYERS) {
      const games = SEEDS.map(seed => playGame(player, seed));
      const average = (pick: (game: typeof games[number]) => number) => games.reduce((sum, game) => sum + pick(game), 0) / games.length;
      rows[`${name} / ${player}`] = {
        "survived (s, per game)": games.map(game => game.survived).join(" "),
        "avg boredom": `${Math.round(average(game => game.averageBoredom) * 100)}%`,
        "holding a toy": `${Math.round(average(game => game.holding) * 100)}%`,
      };
    }
  }
  Object.assign(BOREDOM_TUNING, defaults);

  console.log(`Each player plays ${SEEDS.length} games of up to ${GAME_LIMIT_SECONDS}s, starting at 0% boredom.`);
  console.table(rows);
}, 600_000);
