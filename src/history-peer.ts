import { finding, sameCheck, type CheckResult } from "./check-evidence.ts";
import type { CheckHistory, HistoryHead } from "./check-history.ts";

type Evidence = NonNullable<ReturnType<ReturnType<CheckHistory["bind"]>["evidence"]>>;
type Request = HistoryHead & { source: string };

// The client receives a trusted projection from its own authenticated host.
// Asking for evidence, inspecting and sharing are separate voluntary decisions.
export function historyDecision(request: Request, willing: boolean, skipEmpty: boolean, view?: Evidence) {
  const wait = { type: "wait" } as const;
  if (!willing) return wait;
  const { history, sequence } = request;
  if (view) {
    if (view.history !== history || view.sequence !== sequence || !sameCheck(request.required, view.required)) return wait;
    if (view.records.length) return finding(view.required, view.records) ? { type: "covered" } as const : wait;
    if (view.retired) return wait;
  } else if (!skipEmpty || sequence !== 0) return { type: "evidence" } as const;
  return { type: "inspect", history, sequence } as const;
}

export function shareDecision(request: Request, result: CheckResult, willing: boolean) {
  if (!willing || request.source !== result.source || !finding(request.required, [result])) return { type: "wait" } as const;
  return { type: "share", history: request.history, sequence: request.sequence } as const;
}

// The member may ask once after a refused read. Even when a refresh is
// possible, a spent read or a rejected share cannot trigger another attempt.
export function reconsiderHistory(prior: HistoryHead, current: HistoryHead) {
  return current.history === prior.history && current.sequence > prior.sequence
    && sameCheck(prior.required, current.required);
}
