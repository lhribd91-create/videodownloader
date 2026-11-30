// Safe to import from client components (no server-only code).
export const DEFAULT_UNAVAILABLE = "This tool is temporarily unavailable. Please try again later.";
// Fired by client components when the server answers "unavailable", so the page swaps the tool for the notice at once.
export const UNAVAILABLE_EVENT = "tool-unavailable";
