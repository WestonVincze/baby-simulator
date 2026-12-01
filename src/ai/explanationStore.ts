import { readable } from "svelte/store";
import { get } from "svelte/store";
import { brainReasoner } from "$ai/Reasoner";
import { explainDecision, type DecisionExplanation } from "$ai/explainDecision";
import { contextStore } from "$stores";

/** Decisions happen every 100ms; refreshing the text slower keeps it readable */
const REFRESH_INTERVAL = 300;
const MAX_RECENT = 6;

export type RecentDecision = { headline: string, at: number };

export type ExplanationState = {
  explanation: DecisionExplanation | null
  /** Newest first. Picking up and dropping only last one tick, so keep a short timeline */
  recent: RecentDecision[]
}

/**
 * Plain-language explanation of baby's latest decision. Only listens to the
 * reasoner while something is subscribed, so it costs nothing outside Explain mode.
 */
export const explanationStore = readable<ExplanationState>({ explanation: null, recent: [] }, set => {
  let lastRefresh = 0;
  let lastAppraisal = "";
  let recent: RecentDecision[] = [];

  return brainReasoner.onDecision(decision => {
    const now = performance.now();
    // always refresh straight away when baby switches to a different kind of action
    if (decision.appraisalId === lastAppraisal && now - lastRefresh < REFRESH_INTERVAL) return;
    lastRefresh = now;
    lastAppraisal = decision.appraisalId;

    const context = get(contextStore);
    const explanation = explainDecision(decision, brainReasoner.evaluate(context), context);

    if (recent[0]?.headline !== explanation.headline) {
      recent = [{ headline: explanation.headline, at: now }, ...recent].slice(0, MAX_RECENT);
    }

    set({ explanation, recent });
  });
});
