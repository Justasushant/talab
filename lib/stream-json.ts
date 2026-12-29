// Reads a JSON object while the model is still writing it, so the first sentence can be spoken early.

/** The value of a top-level text field so far. `done` is true once its closing quote has arrived. */
export function partialText(json: string, field: string): { text: string; done: boolean } | null {
  const start = new RegExp(`"${field}"\\s*:\\s*"`).exec(json);
  if (!start) return null;
  let end = start.index + start[0].length;
  const from = end;
  while (end < json.length && json[end] !== '"') end += json[end] === "\\" ? 2 : 1;
  const done = end < json.length;
  let raw = json.slice(from, Math.min(end, json.length));
  // An escape such as \u0915 may still be incomplete.
  if (!done) raw = raw.replace(/\\(u[\da-f]{0,3})?$/i, (cut, _u, at: number) => (/\\*$/.exec(raw.slice(0, at))![0].length % 2 ? cut : ""));
  try {
    return { text: JSON.parse(`"${raw}"`), done };
  } catch {
    return { text: "", done };
  }
}

const END = /[.?!।॥…]+["”’')]*(?=\s|$)/g;

/** Where the first spoken piece can end: after a sentence that is long enough to be worth its own call. */
export function firstSentence(text: string, done: boolean): number {
  for (const m of text.matchAll(END)) {
    const end = m.index + m[0].length;
    if (end >= 16 && (done || end < text.length)) return end;
  }
  return -1;
}
