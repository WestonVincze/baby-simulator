import { writable } from "svelte/store";
import { babyStore } from "./BabyStore";
import { toyStore } from "./ToyStore";
import { gridStore } from "./GridStore";
import { toyBoxOrder } from "./DragStore";
import { Toys } from "$data/Toys";

export enum Scene {
  MainMenu,
  Simulation,
  Explain,
  GameOver
}

export type GameState = {
  activeScene: Scene,
  isPaused: boolean,
  score: number,
  isDebugMode: boolean
}

const initialState: GameState = {
  activeScene: Scene.MainMenu,
  isPaused: false,
  score: 0,
  isDebugMode: false
}

const { subscribe, update } = writable<GameState>({ ...initialState });

/**
 * Helper function for navigating to Main Menu
 */
export const mainMenu = () => {
  update(state => {
    state.activeScene = Scene.MainMenu;
    state.isPaused = true;
    return state;
  })
}

/**
 * Pause or resume game
 */
export const togglePause = () => {
  update(state => {
    state.isPaused = !state.isPaused;
    return state;
  })
}

export const setPaused = (isPaused: boolean) => {
  update(state => {
    state.isPaused = isPaused;
    return state;
  })
}

/**
 * Enable or disable debug features
 */
export const toggleDebug = () => {
  update(state => {
    state.isDebugMode = !state.isDebugMode;
    return state;
  })
}

/**
 * Helper function for starting game or resetting game state
 */
export const startGame = (explainMode: boolean = false) => {
  // initialize / reset game state
  update(state => {
    state.activeScene = explainMode ? Scene.Explain : Scene.Simulation;
    state.isPaused = false;
    state.score = 0;
    return state
  })

  // reset stores
  babyStore.resetBabyStore();
  toyStore.resetToys();
  toyBoxOrder.reset();
  Toys.forEach(data => toyStore.addToy({ loc: "ToyBox", data, position: { x: 0, y: 0 } }));
  gridStore.resetGrid();

  babyStore.initializePreferences(3);
};

/** 
 * End the simulation if the baby's boredom reaches capacity (100%)
 */
babyStore.subscribe(babyData => {
  // check for endless mode and prevent the game over scene (testing purposes)
  const urlParams = new URLSearchParams(window.location.search);
  const isEndlessMode = urlParams.get("endless") === "true";

  if (!isEndlessMode && babyData.boredom >= 1) {
    update(state => {
      state.activeScene = Scene.GameOver;
      state.isPaused = true;
      return state;
    })
  }
});

export const gameStore = {
  subscribe,
  startGame,
  togglePause,
  setPaused,
  toggleDebug,
}
