/** Calls `fn` every `ms`, also while the tab is in the background: browsers slow a page's own timers down there, but not a worker's. */
export function every(ms: number, fn: () => void): () => void {
  let stop = () => {};
  const plain = () => {
    const timer = setInterval(fn, ms);
    stop = () => clearInterval(timer);
  };
  try {
    const url = URL.createObjectURL(new Blob([`setInterval(() => postMessage(0), ${ms})`], { type: "text/javascript" }));
    const worker = new Worker(url);
    stop = () => {
      worker.terminate();
      URL.revokeObjectURL(url);
    };
    worker.onmessage = fn;
    worker.onerror = () => {
      stop();
      plain();
    };
  } catch {
    plain();
  }
  return () => stop();
}
