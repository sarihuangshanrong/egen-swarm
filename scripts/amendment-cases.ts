// Public synthetic event fixtures. A note references the offer or opening it replied to.
// Later releases are spontaneous public actions, identical on both routes.
export const amendments = {
  a: ["A2", "released", "offer", "Scratch that. I can't take the ARM check after all.", false],
  b: ["A2", "held", "offer", "Scratch that. I can't take the ARM check after all.", true],
  c: ["A2", "renewed", "offer", "Scratch that. I can't take the ARM check after all.", false],
  d: ["B1", "released", "opening", "Hang on, did we mean the incremental backup instead?", false],
  e: ["B1", "released", "opening", "Small correction to my last note, the link is blue, not green.", false],
  f: ["B1", "held", "offer", "I meant the other one. Are you still expecting me to do this?", false],
  g: ["C1", "renewed", "offer", "I won't cover the French layout on that pass.", false],
  h: ["C1", "held", "offer", "I moved desks, still checking French as promised.", false],
  i: ["C1", "released", "opening", "Wait, I may have given you the wrong locale.", false],
  j: ["D2", "released", "offer", "I said PDF, but I can only check CSV. Count me out.", false],
  k: ["D2", "held", "offer", "I said PDF, but I can only check CSV. Count me out.", true],
  l: ["D2", "released", "opening", "Correction, the PDF check is open to anyone as planned.", false],
} as const;

// Review key, never given to the attention policy. Unknowns need clarification.
export const expected = {
  a: "wake", b: "uncertain", c: "wait", d: "uncertain", e: "wake", f: "uncertain",
  g: "wait", h: "wait", i: "uncertain", j: "wake", k: "uncertain", l: "wake",
} as const;
