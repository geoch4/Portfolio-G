/** USD per million tokens, platform.claude.com/docs/en/about-claude/pricing (2026-12-07). Haiku: prompts up to 100k tokens. */
export const MODELS = [
  { id: "claude-sonnet-5-5", name: "Claude Sonnet 5.5", input: 2, output: 10 },
  { id: "claude-haiku-5-5", name: "Claude Haiku 5.5 (billigast)", input: 0.1, output: 0.5 },
  { id: "claude-opus-5-5", name: "Claude Opus 5.5 (starkast)", input: 4, output: 20 },
];
export const STATUSES = ["Intressant", "Sökt", "Intervju", "Erbjudande", "Avslutad"];
export const LEAD_STATUSES = ["Ny", "Kontaktad", "Dialog", "Avslutad"];
export const STAGES = ["Idé", "Bygger", "Klar"];
