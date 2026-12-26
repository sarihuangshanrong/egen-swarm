import type { PublicEvent } from "../src/space.ts";
import type { Scenario } from "../src/simulation.ts";

const descriptions: Record<Scenario, string> = {
  single: "Two members notice that the only successful run used cached dependencies.",
  open: "All five members see the request together. Each can offer to write the draft.",
  reminders: "Two members have permission to flag a repeated request while their main models sleep.",
  cancelled: "The first volunteer loses access during a check. When can someone else safely take over?",
  completed: "The first volunteer leaves before the room receives the result of the check.",
  unknown: "The first volunteer loses access. The room cannot confirm whether the check ran.",
};
const labels: Record<string, string> = {
  "run/41": "Cached launch succeeded",
  "run/42": "First use failed offline",
  "run/43": "Offline use worked after setup",
};

const byId = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const traces = JSON.parse(byId("traces").textContent!) as Record<string, PublicEvent[]>;
const tabs = document.querySelectorAll<HTMLButtonElement>("button[data-case]");
const reverse = byId<HTMLInputElement>("reverse");
const step = byId<HTMLInputElement>("step");
const button = (id: string) => byId<HTMLButtonElement>(id);
const thread = byId("events");
const sources = byId("sources");
let scenario: Scenario = "single";
let timer: number | undefined;

function node(tag: string, text = "") {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

function pause() {
  window.clearInterval(timer);
  timer = undefined;
  button("play").setAttribute("aria-label", "Play replay");
  byId("icon").setAttribute("d", "M6 3 21 12 6 21Z");
}

function render(index: number) {
  const events = traces[scenario + (reverse.checked ? "-reverse" : "")]!;
  step.max = String(events.length);
  step.value = String(index);
  const cursor = step.valueAsNumber;
  const atEnd = cursor === events.length;
  if (atEnd) pause();
  byId("counter").textContent = cursor + " / " + events.length;
  button("back").disabled = cursor === 1;
  button("end").disabled = button("next").disabled = atEnd;

  // Rebuild from the selected prefix, including after a rewind or a branch change.
  const proof = new Set<string>();
  let sentence = "Waiting for a volunteer to submit a draft.";
  let outcome = "In progress";
  let version = "";
  thread.replaceChildren();
  for (const event of events.slice(0, cursor)) {
    const item = node("li");
    const author = node("strong", event.actor);
    if (event.automatic) author.append(node("small", "automatic"));
    item.append(node("code", event.id), author, node("span", event.message));
    thread.append(item);

    if (event.type === "goal.opened" || event.type === "sandbox.observed") {
      for (const source of event.sources ?? []) proof.add(source);
    }
    switch (event.type) {
      case "draft.submitted":
        [version = "", sentence = ""] = event.message.split(" — ");
        outcome = "Draft " + version;
        break;
      case "draft.challenged":
        outcome = "Challenged";
        break;
      case "draft.accepted":
        outcome = "Accepted " + version;
        break;
      case "work.unknown":
        outcome = "Blocked";
        sentence = "The first check has no receipt. A repeat could duplicate the work.";
        break;
      case "work.open":
      case "sandbox.observed":
        if (outcome === "Blocked") {
          outcome = "In progress";
          sentence = event.type === "work.open"
            ? "Cancellation confirmed. A new volunteer can take the check."
            : "The missing result arrived. The team can use it.";
        }
        break;
    }
  }
  thread.scrollTop = thread.scrollHeight;
  byId("outcome").textContent = outcome;
  byId("sentence").textContent = sentence;
  sources.replaceChildren();
  for (const source of proof) {
    const item = node("li");
    item.append(node("code", source), labels[source] ?? "Observation");
    sources.append(item);
  }
}

function select(name: Scenario) {
  pause();
  scenario = name;
  tabs.forEach(tab => tab.setAttribute("aria-pressed", String(tab.dataset.case === name)));
  byId("description").textContent = descriptions[name];
  render(1);
}

tabs.forEach(tab => tab.addEventListener("click", () => select(tab.dataset.case as Scenario)));
reverse.addEventListener("change", () => { pause(); render(step.valueAsNumber); });
step.addEventListener("input", () => { pause(); render(step.valueAsNumber); });
button("back").onclick = () => { pause(); render(step.valueAsNumber - 1); };
button("next").onclick = () => { pause(); render(step.valueAsNumber + 1); };
button("end").onclick = () => { pause(); render(Number(step.max)); };
button("play").onclick = () => {
  if (timer !== undefined) return pause();
  if (step.value === step.max) render(1);
  button("play").setAttribute("aria-label", "Pause replay");
  byId("icon").setAttribute("d", "M5 3H10V21H5Z M14 3H19V21H14Z");
  timer = window.setInterval(() => render(step.valueAsNumber + 1), 1100);
};

select("single");
render(Number(step.max));
