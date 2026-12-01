import { writable } from "svelte/store";
import type { AppraisalScore, DebugData } from "$types";

const createDebugStore = () => {
  const { subscribe, update } = writable<DebugData>(({
    appraisals: [],
    selectedAppraisal: null
  }));

  /** Replace all appraisal scores, keeping the selected appraisal in sync */
  const setAppraisals = (appraisals: AppraisalScore[]): void => {
    update((state) => ({
      appraisals,
      selectedAppraisal: state.selectedAppraisal
        ? appraisals.find(a => a.name === state.selectedAppraisal!.name) ?? null
        : null,
    }));
  }

  const selectAppraisal = (appraisal: AppraisalScore) => {
    update((state) => ({
      ...state,
      selectedAppraisal: appraisal,
    }));
  }

  const resetSelection = () => {
    update((state) => ({
      ...state,
      selectedAppraisal: null,
    }));
  }

  return {
    subscribe,
    setAppraisals,
    selectAppraisal,
    resetSelection
  }
}

export const debugStore = createDebugStore();
