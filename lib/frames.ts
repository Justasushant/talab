// One response carries both words and sound: [kind: 1 byte][length: 4 bytes][payload].
// Kind 0 is a JSON event, kind 1 is raw 16-bit PCM.
import type { Event } from "./types.ts";

const HEAD = 5;
const MAX = 4_000_000;

function frame(kind: 0 | 1, body: Uint8Array): Uint8Array<ArrayBuffer> {
  const out = new Uint8Array(HEAD + body.length);
  out[0] = kind;
  new DataView(out.buffer).setUint32(1, body.length);
  out.set(body, HEAD);
  return out;
}
export const eventFrame = (e: Event) => frame(0, new TextEncoder().encode(JSON.stringify(e)));
export const audioFrame = (pcm: Uint8Array) => frame(1, pcm);

/** Rebuilds the frames, however the network cut them up. */
export async function* readFrames(stream: ReadableStream<Uint8Array>): AsyncGenerator<Event | Uint8Array<ArrayBuffer>> {
  const reader = stream.getReader();
  let buffer = new Uint8Array(0);
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) {
        if (buffer.length) throw new Error("cut_off");
        return;
      }
      const joined = new Uint8Array(buffer.length + value.length);
      joined.set(buffer);
      joined.set(value, buffer.length);
      buffer = joined;
      while (buffer.length >= HEAD) {
        const size = new DataView(buffer.buffer, buffer.byteOffset).getUint32(1);
        if (size > MAX) throw new Error("bad_frame");
        if (buffer.length < HEAD + size) break;
        const body = buffer.slice(HEAD, HEAD + size);
        const kind = buffer[0];
        buffer = buffer.slice(HEAD + size);
        yield kind === 0 ? (JSON.parse(new TextDecoder().decode(body)) as Event) : body;
      }
    }
  } finally {
    void reader.cancel().catch(() => {});
  }
}
