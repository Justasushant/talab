// A Redis server of your own, over REDIS_URL. Only the few commands of lib/budget.ts, which all answer with a number.
import { connect } from "node:net";
import { connect as connectTls } from "node:tls";

const WAIT_MS = 3000;
/** A serverless instance can sleep for minutes and wake up with a dead connection. After this pause a new one is made. */
const IDLE_MS = 20_000;

type Waiting = { done: (n: number) => void; fail: (e: Error) => void };
type Link = { url: string; send: (command: string[]) => Promise<number>; used: number; open: boolean; close: () => void };

const pack = (c: string[]) => `*${c.length}\r\n${c.map((x) => `$${Buffer.byteLength(x)}\r\n${x}\r\n`).join("")}`;

function link(url: string): Link {
  const u = new URL(url);
  if (u.protocol !== "redis:" && u.protocol !== "rediss:") throw new Error("REDIS_URL must start with redis:// or rediss://");
  const host = u.hostname.replace(/^\[|\]$/g, "");
  const port = Number(u.port || 6379);
  const socket = u.protocol === "rediss:" ? connectTls({ host, port, servername: host }) : connect({ host, port });
  const waiting: Waiting[] = [];
  let rest = "";
  const self: Link = {
    url,
    used: Date.now(),
    open: true,
    close() {
      if (!self.open) return;
      self.open = false;
      socket.destroy();
      // Never the server's own words: they may hold the address.
      for (const w of waiting.splice(0)) w.fail(new Error("redis closed"));
    },
    send(command) {
      self.used = Date.now();
      socket.ref();
      return new Promise<number>((done, fail) => {
        const timer = setTimeout(() => self.close(), WAIT_MS);
        const end = () => {
          clearTimeout(timer);
          if (!waiting.length) socket.unref();
        };
        waiting.push({
          done: (n) => { end(); done(n); },
          fail: (e) => { end(); fail(e); },
        });
        socket.write(pack(command));
      });
    },
  };
  socket.setNoDelay(true);
  socket.setEncoding("utf8");
  socket.on("error", self.close);
  socket.on("close", self.close);
  socket.on("data", (text) => {
    rest += text;
    for (;;) {
      // +OK, -ERR why, :5, $-1 (nothing stored), or $1 and then the text on a line of its own
      const m = /^(?:([+\-:])([^\r\n]*)\r\n|\$(-1)\r\n|\$\d+\r\n([^\r\n]*)\r\n)/.exec(rest);
      if (!m) return;
      rest = rest.slice(m[0].length);
      const w = waiting.shift();
      if (m[1] === "-") {
        w?.fail(new Error("redis refused"));
        return self.close();
      }
      w?.done(m[1] === "+" || m[3] ? 0 : Number(m[2] ?? m[4]));
    }
  });
  // Signing in is sent ahead of the first command. If it fails, nothing after it may count.
  const user = decodeURIComponent(u.username);
  const password = decodeURIComponent(u.password);
  const db = u.pathname.slice(1);
  const first: string[][] = [];
  if (password) first.push(user ? ["AUTH", user, password] : ["AUTH", password]);
  if (db) first.push(["SELECT", db]);
  for (const c of first) self.send(c).catch(() => {}); // a refusal has already closed the connection
  return self;
}

let now: Link | null = null;
/** One connection per instance, kept open between calls. A command is never sent twice: it may have been counted. */
export async function ownRedis(url: string, command: string[]): Promise<number> {
  if (now && (!now.open || now.url !== url || Date.now() - now.used > IDLE_MS)) {
    now.close();
    now = null;
  }
  now ??= link(url);
  return now.send(command);
}
