export type Check = "clean" | "workaround";
export type Receipt = "pending" | "completed" | "cancelled";

export interface ReceiverState {
  operations: [string, { check: Check; status: Receipt }][];
  slot?: string;
}

export const runs = {
  clean: { ref: "run/42", observation: "First use with an empty cache failed offline." },
  workaround: { ref: "run/43", observation: "Offline use succeeded after initial online setup." },
} as const;

/** The trusted fixture controls execution separately from delivery of the receipt. */
export class Sandbox {
  readonly #operations = new Map<string, { check: Check; status: Receipt }>();
  #slot?: string;

  constructor(saved?: ReceiverState) {
    if (!saved) return;
    for (const [id, op] of saved.operations) this.#operations.set(id, { ...op });
    this.#slot = saved.slot;
  }

  checkpoint(): ReceiverState {
    return structuredClone({ operations: [...this.#operations], slot: this.#slot });
  }

  dispatch(id: string, check: Check): void {
    if (this.#operations.has(id)) throw new Error("Operation ID already used");
    if (this.#slot) throw new Error("Sandbox occupied");
    this.#operations.set(id, { check, status: "pending" });
    this.#slot = id;
  }

  /** Completion and a permanent cancellation exclude each other, even after a lost receipt. */
  resolve(id: string, outcome: Exclude<Receipt, "pending">): void {
    if (outcome !== "completed" && outcome !== "cancelled") throw new Error("Invalid receipt");
    const op = this.#operations.get(id);
    if (!op) throw new Error("Unknown operation");
    if (op.status === outcome) return;
    if (op.status !== "pending") throw new Error("Terminal receipt");
    op.status = outcome;
  }

  lookup(id: string, check: Check): Receipt {
    const op = this.#operations.get(id);
    if (!op || op.check !== check) return "pending";
    if (op.status !== "pending" && this.#slot === id) this.#slot = undefined;
    return op.status;
  }

  get executions(): number {
    return [...this.#operations.values()].filter(op => op.status === "completed").length;
  }
}
