export const replayWidths = [1280, 320] as const;
const steps = ["start", "desk", "browser", "tab", "home", "popup", "recording",
  "challenge", "agent focus", "rewind", "alternate", "return"] as const;
export type ReplayStep = typeof steps[number];

export const replayInterruption = (width: typeof replayWidths[number], step: ReplayStep) =>
  "public replay " + width + " · last completed " + step;

export const replayInterruptions = new Set(replayWidths.flatMap(width =>
  steps.map(step => replayInterruption(width, step))));
