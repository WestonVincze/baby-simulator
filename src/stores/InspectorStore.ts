import { writable } from "svelte/store";

/** Id of the toy shown in the toy inspector, or null when it's closed */
export const inspectedToyId = writable<string | null>(null);
