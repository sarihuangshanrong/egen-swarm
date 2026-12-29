// Loaded only into a disposable measurement process. Never delegate to a network fetch.
import { writeFileSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";

// Even a complete, priced run of this provider is a simulation.
process.env.EGEN_SIMULATED_INFERENCE = "1";
const model = "zcode/GLM-5.3-Flash";
const fault = process.env.EGEN_TEST_FAULT;
const calls: string[] = [];
process.on("exit", () => writeFileSync("calls.json", JSON.stringify(calls)));
globalThis.fetch = async (input, init) => {
  const url = String(input);
  if (url === "http://127.0.0.1:1/v1/models") return Response.json({ data: [{ id: model }] });
  if (url.endsWith("/systemone")) {
    calls.push("jev");
    const n = calls.filter(call => call === "jev").length;
    if (fault === "rejected" || (fault === "race" && n === 1) || (fault === "late" && n === 2)) {
      if (fault === "late") await delay(30);
      return new Response("provider-detail", { status: 451 });
    }
    if (fault === "race") await delay(30);
    if (fault === "malformed") return Response.json({ answers: {} });
    return Response.json({ id: "sensitive-id", model: "jev-1.14.0",
      usage: { input_tokens: 1000, output_tokens: 125 }, answers: { attention: {
      type: "choice", choice: "uncertain", confidence: 1, probabilities: { wait: 0, wake: 0, uncertain: 1 },
    } } });
  }
  if (url === "http://127.0.0.1:1/v1/chat/completions") {
    calls.push("pi");
    const effort = fault === "direct-fifth" ? "none" : fault === "low" || fault === "none" ? fault : undefined;
    const limitTest = fault === "needs-129" || fault === "short-fifth" || !!effort;
    if (fault === "meter" || limitTest) writeFileSync("sent.json", JSON.stringify(calls));
    const body = limitTest && JSON.parse(String(init?.body));
    if (limitTest && (body.reasoning_effort !== effort
      || body.messages.some((m: { content: unknown }) => JSON.stringify(m.content).includes("private marker")))) {
      throw new Error("Unexpected transfer options");
    }
    const limit = body.max_tokens;
    const capped = limitTest && (limit < 129 || ((fault === "short-fifth" || fault === "direct-fifth") && calls.length === 5));
    const truncated = capped || fault === "truncated" || fault === "truncate-at-" + calls.length
      || (fault === "escalation" && calls.includes("jev"));
    const choices = [{ index: 0, delta: { role: "assistant", content: fault === "maximum" ? "wait" : "wake" }, finish_reason: truncated ? "length" : "stop" }];
    const tokens = capped ? limit : 129;
    const usage = limitTest ? { prompt_tokens: 94, completion_tokens: tokens, total_tokens: 94 + tokens } : undefined;
    return new Response("data: " + JSON.stringify({ id: "sensitive-id-" + calls.length, model, choices, usage })
      + "\n\ndata: [DONE]\n\n", { headers: { "content-type": "text/event-stream" } });
  }
  calls.push("unexpected");
  throw new Error("Unexpected test request");
};
