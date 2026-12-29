// An adapter may take time to stop after cancellation. Stop waiting
// independently and observe both outcomes even if it settles much later.
export async function untilAbort<T>(signal: AbortSignal, start: () => Promise<T>): Promise<T> {
  signal.throwIfAborted();
  let stop!: () => void;
  const pending = new Promise<T>((resolve, reject) => {
    stop = () => reject(signal.reason);
    signal.addEventListener("abort", stop, { once: true });
    start().then(resolve, reject);
  });
  try {
    const result = await pending;
    signal.throwIfAborted();
    return result;
  } finally {
    signal.removeEventListener("abort", stop);
  }
}
