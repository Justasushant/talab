// The whole conversation, apart from how it looks: when the microphone is open, whose turn it is, what was
// said, and what happens when something fails. React only draws `state`.
import { coach, comfort, fitting, follow, instead, mayPass, opening, outcomeOf, ownGame } from "./coach.ts";
import { waiting } from "./everyday.ts";
import { companion, NEW_LOCAL, PERSON, saysBye, type Local } from "./companion.ts";
import { deviceVoice, speakOnDevice, stopDeviceVoice, wakeDeviceVoice } from "./device-voice.ts";
import { careText } from "./duel.ts";
import { canListen, Ear } from "./ear.ts";
import { readFrames } from "./frames.ts";
import type { Device } from "./guides.ts";
import { isHarmful, namesHarm } from "./guard.ts";
import { asksLang, fromText, type Lang } from "./lang.ts";
import { newEntry, toReason, type Entry, type Outcome, type Reason } from "./journal.ts";
import { toSend, type Memory } from "./memory.ts";
import { Player } from "./player.ts";
import { ROUND_S, roundSteps, roundText, type RoundStep } from "./round.ts";
import { misfit, seated } from "./session.ts";
import { both, coachText, reworded, riskText, type Spoken } from "./spoken.ts";
import type { NoteKey } from "./strings/index.ts";
import { every } from "./ticker.ts";
import { categoryOf, isRiddle, NO_NOTES, NO_URGE, type Fact, type Game, type Meta, type Notes, type ResearchResponse, type Risk, type Search, type Craving, type RiddleGame, type StatusResponse, type Trigger, type Turn, type Urge } from "./types.ts";
import { aboutThem, notWanted, smallTalk } from "./meaning.ts";
import { normalize, screen, screenIn } from "./understand.ts";

/** "waiting": Talab is done, and the person taps to answer. "paused": microphone off until a tap. "round": the one-minute round, microphone off. */
export type Phase = "home" | "opening" | "listening" | "hearing" | "thinking" | "speaking" | "waiting" | "paused" | "round" | "redirect" | "done";
/** How the person agreed to talk. null: nothing goes to the AI. */
export type Consent = "hands" | "tap" | null;

export type State = {
  phase: Phase;
  lang: Lang;
  consent: Consent;
  server: StatusResponse | null;
  online: boolean;
  micOpen: boolean;
  muted: boolean;
  canReplay: boolean;
  turns: Turn[];
  note: NoteKey | "";
  nudge: boolean;
  risk: Risk | null;
  taken: boolean;
  search: Search | null;
  searching: boolean;
  result: ResearchResponse | null;
  noResult: boolean;
  /** The model spoke of the tobacco quitline. The number itself comes from the app. */
  quitline: boolean;
  /** The one-minute round: seconds left, and which step. */
  round: { left: number; steps: RoundStep[]; step: number } | null;
  /** The round is over or was stopped. What came of it has not been said yet. */
  outcome: { product: Craving; trigger: Trigger; round: boolean } | null;
  offers: Fact[];
  timings: [step: string, ms: number][];
};

const NUDGE_MS = 10_000;
const PAUSE_MS = 35_000;
const AWAY_MS = 180_000; // the same while another tab is open
const QUIET_MS = 25_000; // no sign of life from the server for this long: the connection is gone
const KEEP_TURNS = 16;

/** What is sent. `lead`: the first part of the same thought, which had no answer yet. */
type Said = { clip?: Blob; voiced?: number; text?: string; over: boolean; lead?: string };
type Live = {
  lead: string;
  /** The urge and the game before this turn. */
  was: [Urge, Game | null, RiddleGame["id"][]];
  ctrl: AbortController;
  /** Settles as soon as the words are known, or never will be. */
  heard: Promise<void>;
  settle: () => void;
  text: string;
  reply: Turn | null;
  audible: boolean;
  over: boolean;
  meta: Meta | null;
  round: boolean; // the one-minute round comes next
  kept: boolean; // its notes, offers and search question are in the state
  at: number;
};

export type Hooks = { memory: () => Memory; fixed: () => boolean; onLang: (lang: Lang) => void; onRefresh: () => void; onLog: (entry: Entry) => void; onReason: (id: string, reason: Reason) => void };

const FRESH = { turns: [] as Turn[], note: "" as const, nudge: false, risk: null, taken: false, search: null, searching: false, result: null, noResult: false, timings: [], canReplay: false, quitline: false, round: null, outcome: null };

export class Conversation {
  state: State = { phase: "home", lang: "hinglish", consent: null, server: null, online: true, micOpen: false, muted: false, offers: [], ...FRESH };
  private listeners = new Set<() => void>();
  private hooks: Hooks;
  private player = new Player();
  private ear: Ear;
  private live: Live | null = null;
  private notes: Notes = NO_NOTES;
  private game: Game | null = null;
  private played: RiddleGame["id"][] = [];
  private urge: Urge = NO_URGE;
  private local: Local = NEW_LOCAL;
  private found = false; // results are on the screen, and the model has not been told yet
  private failures = 0;
  private asked = 0; // turns the AI answered
  private echoes = 0;
  private mic = false; // the person used the microphone in this conversation
  private voiceRun = 0;
  private stops = 0; // how often the person stopped everything: a sentence that waits its turn is then dropped
  private resume = false; // listen again when the keyboard closes
  private away = false; // the page is in the background
  private slept = false; // it was not the person who paused
  private openedAt = 0;
  private wasOver = false; // the person started while Talab was speaking
  private stopClock: (() => void) | null = null;
  private roundAt = 0;
  private roundFor: { product: Craving; trigger: Trigger } = { product: "unknown", trigger: "unknown" };
  private roundNext = false;
  private logged = ""; // the last entry whose reason is still unknown
  private silence: ReturnType<typeof setTimeout>[] = [];

  constructor(hooks: Hooks) {
    this.hooks = hooks;
    this.ear = new Ear({ start: () => this.onStart(), end: (clip, voiced) => void this.onClip(clip, voiced), lost: () => this.sleep() });
  }

  subscribe = (fn: () => void) => {
    this.listeners.add(fn);
    return () => void this.listeners.delete(fn);
  };
  snapshot = () => this.state;
  set(part: Partial<State>) {
    this.state = { ...this.state, ...part, micOpen: this.ear?.isOpen ?? false };
    this.listeners.forEach((fn) => fn());
  }
  level = () => {
    const { round } = this.state;
    // The blob breathes along: eight seconds in and out.
    if (round) return round.steps[round.step].id === "breathe" ? 0.35 * (1 - Math.cos((2 * Math.PI * (performance.now() - this.roundAt)) / 8000)) : 0.05;
    return this.voiceLevel();
  };
  private voiceLevel = () => Math.max(this.ear.level * (this.state.phase === "speaking" ? 0 : 1), this.player.level());

  get ai() {
    const { server, online, consent } = this.state;
    return !!server?.ai && online && consent !== null;
  }
  get active() {
    return !["home", "done"].includes(this.state.phase);
  }

  // ---- Taps ----

  /** The orb. Always does the one thing that makes sense right now. */
  tap() {
    const { phase } = this.state;
    void this.player.unlock().then(() => (phase === "home" || phase === "done") && this.player.calm()).catch(() => {});
    if (phase === "home" || phase === "done") {
      this.reset();
      void this.listen(true);
    } else if (phase === "paused" || phase === "waiting") void this.listen(true);
    else if (phase === "speaking" || phase === "round") {
      this.cutIn();
      void this.listen(true);
    } else if (phase === "hearing") this.ear.finish(true);
    else if (phase === "listening" && performance.now() - this.openedAt > 500) this.pause(); // not the second half of a double tap
  }

  private reset() {
    this.drop();
    this.notes = NO_NOTES;
    this.game = null;
    this.played = [];
    this.urge = NO_URGE;
    this.local = NEW_LOCAL;
    this.found = this.roundNext = false;
    this.logged = "";
    this.asked = this.echoes = 0;
    this.set({ ...FRESH, offers: [] });
  }

  /** Everything said is forgotten, except what is offered for the memory. */
  end() {
    const offers = this.state.offers;
    this.close();
    this.player.cue("end");
    this.reset();
    this.set({ phase: "done", offers });
  }

  /** The page is leaving. */
  close() {
    this.stops++;
    this.haltRound();
    this.drop();
    this.quiet();
    this.ear.close();
    this.set({});
  }

  pause() {
    if (this.state.phase === "redirect") return this.hush(); // the words and numbers stay
    if (!this.active) return;
    this.close();
    this.set({ phase: "paused", nudge: false });
  }

  /** Paused by the app: by silence, or because the phone took the microphone away. Goes on when the person comes back. */
  private sleep() {
    this.pause();
    this.slept = this.state.phase === "paused";
  }

  /** Another tab or app came to the front, or this page is back. Hands-free talk goes on meanwhile; with "every time by tap" the microphone closes. */
  visible(here: boolean) {
    this.away = !here;
    if (!here) {
      if (this.ear.isOpen && this.state.consent !== "hands") this.sleep();
    } else {
      void this.player.unlock(true).catch(() => {});
      if (this.slept && this.state.phase === "paused" && this.mic && !this.state.muted && this.ai) {
        // The microphone opens by itself only for those who agreed to that.
        if (this.state.consent === "hands") return void this.listen();
      }
    }
    if (this.state.phase === "listening") this.wait();
  }
  /** The page is going away. If the browser brings the same page back, the conversation is still there. */
  leave() {
    if (this.active && this.state.phase !== "paused") this.sleep();
    else this.close();
  }

  mute(muted: boolean) {
    this.player.setMuted(muted);
    if (muted) stopDeviceVoice();
    this.set({ muted });
    // Muted means quiet on both sides: the microphone closes, and opens again only after a tap.
    if (!muted) return;
    this.mic = this.resume = false;
    if (!this.ear.isOpen && this.state.phase !== "opening") return;
    this.quiet();
    this.ear.close();
    this.set(["opening", "listening", "hearing"].includes(this.state.phase) ? { phase: this.live ? "thinking" : "waiting", nudge: false } : {});
  }

  /** The keyboard is open: nothing should listen or talk meanwhile. */
  startTyping() {
    void this.player.unlock().catch(() => {});
    wakeDeviceVoice();
    if (this.active && this.state.phase !== "redirect") {
      this.resume = !["paused", "waiting"].includes(this.state.phase);
      this.cutIn();
      this.ear.close();
      this.quiet();
      this.set({ phase: "waiting", nudge: false });
    }
  }
  stopTyping() {
    if (this.resume && this.state.phase === "waiting" && !this.live && this.mic && this.state.consent === "hands") void this.listen();
  }

  type(text: string) {
    if (!this.active) this.reset();
    this.quiet();
    this.cutIn();
    this.set({ phase: "thinking", note: "", nudge: false });
    if (this.ai) void this.send({ text, over: false });
    else this.answerLocally(text);
  }

  replay() {
    if (this.live || !this.state.canReplay) return;
    const run = ++this.voiceRun;
    this.quiet();
    this.ear.mode = "deaf";
    this.set({ phase: "speaking", nudge: false });
    void this.player.replay().then(() => run === this.voiceRun && this.state.phase === "speaking" && void this.next());
  }

  /** From the safety screen back into the conversation. */
  keepTalking() {
    this.hush();
    this.set({ phase: "waiting" });
    if (this.mic) void this.listen(true);
  }
  setTaken() {
    this.set({ taken: true });
  }
  redirect(risk: Risk) {
    this.showRisk(risk, riskText(risk, this.state.lang).caption);
  }

  // ---- Listening ----

  /** What happens when nobody says anything. */
  private wait() {
    this.quiet();
    this.silence = [
      setTimeout(() => this.state.phase === "listening" && this.set({ nudge: true }), NUDGE_MS),
      setTimeout(() => this.state.phase === "listening" && (this.away ? this.sleep() : this.pause()), this.away ? AWAY_MS : PAUSE_MS),
    ];
  }
  private quiet() {
    this.silence.forEach(clearTimeout);
    this.silence = [];
  }

  private async listen(byTap = false) {
    this.quiet();
    if (byTap) this.mic = true;
    if (!this.ear.isOpen) {
      this.set({ phase: "opening", note: byTap ? "" : this.state.note, nudge: false });
      try {
        await this.ear.open();
      } catch (err) {
        const why = err instanceof Error ? err.message : "";
        if (why !== "cancelled") {
          this.mic = false;
          this.set({ phase: this.state.turns.length ? "waiting" : "home", note: why === "denied" ? "mic_denied" : "unsupported" });
        }
        return;
      }
      if (byTap) this.player.cue("listen");
    }
    this.ear.mode = "open";
    if (byTap) this.openedAt = performance.now();
    this.slept = false;
    this.set({ phase: "listening", nudge: false });
    this.wait();
  }

  /** After Talab has finished: listen again only if the person agreed to that. */
  private async next() {
    if (this.state.risk && this.state.phase === "redirect") return;
    if (this.mic && !this.state.muted && this.ai && this.state.consent === "hands") return this.listen();
    this.ear.close();
    this.set({ phase: "waiting", nudge: false });
  }

  private onStart() {
    this.quiet();
    const over = this.state.phase === "speaking";
    if (over) {
      stopDeviceVoice();
      this.player.hold();
    }
    if (over && !this.live) this.voiceRun++; // a replay
    this.wasOver = over;
    this.set({ phase: "hearing", nudge: false, note: "" });
  }

  private async onClip(clip: Blob | null, voiced: number) {
    const over = this.wasOver;
    if (!clip) {
      // A cough, a door. Go on as if nothing had happened. While the last sentence is still being understood, that means wait.
      if (this.live && !this.live.text) return this.set({ phase: "thinking" });
      if (this.player.held) return this.goOnSpeaking();
      if (this.live) return this.set({ phase: "thinking" });
      return this.listen();
    }
    if (this.state.consent !== "hands" || this.state.muted) this.ear.close();
    this.set({ phase: "thinking" });
    const before = this.live;
    let lead = "";
    if (before && !over) {
      // Still talking while Talab was thinking: both parts belong together.
      const { stops } = this;
      await before.heard;
      if (stops !== this.stops || !this.active || ["redirect", "paused"].includes(this.state.phase)) return;
      if (this.live === before) {
        // One thought in two parts is understood as one. What the first part alone had led to is taken back.
        lead = before.text.slice(-800);
        if (lead) [this.urge, this.game, this.played] = before.was;
        this.drop();
      }
      this.set({ phase: "thinking" });
    }
    await this.send({ clip, voiced, over, lead });
  }

  private goOnSpeaking() {
    if (this.live) this.live.audible = true;
    this.set({ phase: "speaking" });
    this.ear.mode = "deaf";
    this.player.release();
    if (!this.live) void this.player.finished().then(() => this.state.phase === "speaking" && void this.next());
  }

  // ---- One turn ----

  private stopVoice() {
    this.voiceRun++;
    stopDeviceVoice();
    this.player.clear();
    if (this.state.canReplay) this.set({ canReplay: false });
  }
  /** Gives up the turn in progress. What was already heard stays, marked as cut off. */
  private drop(turn = this.live) {
    this.stopVoice();
    if (!turn) return;
    turn.ctrl.abort();
    turn.settle();
    if (turn.reply) this.editReply(turn, turn.audible ? { cut: true } : null);
    if (this.live === turn) this.live = null;
  }
  private cutIn() {
    this.stops++;
    this.haltRound();
    if (this.live?.audible) this.keep(this.live); // a question that was already heard can still be answered
    this.drop();
  }
  /** Stops the voice and the download on the safety screen. The words were shown, so they stay. */
  private hush() {
    if (this.live) this.live.audible = true;
    this.drop();
  }
  /** Back to what Talab was saying, unless the person has started again. */
  private backTo(before: Live | null) {
    this.live = before;
    if (this.state.phase === "hearing") this.wasOver = true;
    else this.goOnSpeaking();
  }
  private editReply(turn: Live, part: Partial<Turn> | null) {
    const old = turn.reply;
    turn.reply = part && old ? { ...old, ...part } : null;
    const turns = this.state.turns.flatMap((t) => (t !== old ? [t] : turn.reply ? [turn.reply] : []));
    this.set({ turns });
  }

  private body(input: Said) {
    const { lang, risk, search } = this.state;
    const turns = input.lead ? this.state.turns.slice(0, this.lastSaid()) : this.state.turns;
    const now = new Date();
    return {
      text: input.text ?? "", lang, fixed: this.hooks.fixed(), over: input.over, quiet: this.state.muted, ...(input.clip && { voiced: input.voiced ?? 0, lead: input.lead ?? "" }),
      turns: turns.slice(-KEEP_TURNS).map(({ who, text, cut }, i, kept) => {
        const now = input.over && who === "talab" && i === kept.length - 1; // being interrupted by these very words
        return { who, text: text.slice(0, 1000), ...(cut || now ? { cut: true } : {}) };
      }),
      notes: this.notes, memory: toSend(this.hooks.memory()), risk, search, found: this.found, game: this.game, urge: this.urge, played: this.played,
      time: now.toLocaleString("en-GB", { weekday: "long", hour: "2-digit", minute: "2-digit" }),
    };
  }

  /** Where the person's last sentence stands. */
  private lastSaid = () => this.state.turns.findLastIndex((t) => t.who === "user");

  private atTurnLimit() {
    const limit = this.state.server?.turnLimit;
    return limit !== null && this.asked >= (limit ?? 0);
  }

  private async send(input: Said) {
    if (this.atTurnLimit()) {
      this.close();
      return this.set({ phase: "waiting", note: "limit" });
    }
    const before = this.live; // only when Talab was interrupted: kept until we know that it was not an echo
    if (before?.audible) this.keep(before);
    let settle = () => {};
    const heard = new Promise<void>((r) => (settle = r));
    const turn: Live = { ctrl: new AbortController(), heard, settle, text: "", reply: null, audible: false, over: input.over, meta: null, round: false, kept: false, at: performance.now(), lead: input.lead ?? "", was: [this.urge, this.game, this.played] };
    this.live = turn;
    this.ear.mode = "open";
    const state = JSON.stringify(this.body(input));
    let body: BodyInit = state;
    if (input.clip) {
      const form = new FormData();
      form.set("audio", input.clip);
      form.set("state", state);
      body = form;
    }
    if (input.text) this.hear(turn, input.text, this.state.lang);
    this.set({ timings: [] });

    let code = "";
    let watch = setTimeout(() => {}, 0);
    const alive = () => {
      clearTimeout(watch);
      watch = setTimeout(() => turn.ctrl.abort(new Error("quiet")), QUIET_MS);
    };
    const superseded = () => turn.ctrl.signal.aborted && (turn.ctrl.signal.reason as Error | undefined)?.message !== "quiet";
    try {
      alive();
      const res = await fetch("/api/converse", { method: "POST", body, signal: turn.ctrl.signal, headers: input.clip ? {} : { "Content-Type": "application/json" } });
      if (!res.ok || !res.body) code = (await res.json().catch(() => null))?.error ?? "upstream";
      else {
        code = "lost"; // until "done" arrives
        for await (const frame of readFrames(res.body)) {
          if (turn.ctrl.signal.aborted) break;
          alive();
          if (frame instanceof Uint8Array) {
            this.player.push(frame);
          } else if (frame.type === "done") code = code === "lost" ? "" : code;
          else if (frame.type === "error") code = frame.code;
          else if (frame.type === "echo") {
            turn.settle();
            this.echoes++;
            return this.backTo(before);
          } else this.onEvent(turn, frame, before);
        }
      }
    } catch {
      code = "lost";
    } finally {
      clearTimeout(watch);
    }
    if (superseded()) return;
    turn.settle();
    if (this.live === turn) this.player.flush();
    if (code) return this.failed(turn, code, input, before);
    const played = await this.player.finished();
    if (this.live !== turn) return;
    if (!played) this.set({ note: "no_voice" });
    if (this.player.gap) this.set({ timings: [...this.state.timings, ["silence inside the voice", this.player.gap]] });
    this.live = null;
    this.after(turn);
  }

  private hear(turn: Live, text: string, lang: Lang, before: Live | null = null) {
    if (turn.text) return;
    this.failures = 0;
    if (this.hooks.fixed()) lang = this.state.lang; // chosen by hand, maybe just now
    if (before) this.drop(before);
    else if (turn.over) {
      this.stopVoice(); // a replay was interrupted
    }
    this.live = turn;
    turn.text = text;
    this.player.begin(() => {
      if (this.live !== turn) return;
      this.set({ timings: [...this.state.timings, ["heard on the phone", Math.round(performance.now() - turn.at)]] });
      this.audible(turn);
    });
    if (lang !== this.state.lang) this.hooks.onLang(lang);
    this.found = false;
    const how = this.state.outcome && outcomeOf(text);
    if (how) this.log(how); // said instead of tapped
    this.set({ lang, canReplay: false, quitline: false, turns: [...(turn.lead ? this.state.turns.slice(0, this.lastSaid()) : this.state.turns), { who: "user", text }] });
  }

  private audible(turn: Live) {
    this.set({ canReplay: !this.state.muted });
    // The person may be adding something at this very moment. Then the reply waits, unheard.
    if (this.state.phase === "hearing") return this.player.hold();
    turn.audible = true;
    if (this.state.phase === "redirect") return;
    this.ear.mode = "deaf";
    this.set({ phase: "speaking" });
  }

  private onEvent(turn: Live, e: Exclude<import("./types.ts").Event, { type: "done" | "error" | "echo" }>, before: Live | null) {
    if (e.type === "heard") {
      this.hear(turn, e.text, e.lang, before);
      // Safety first: a dangerous sentence is never merged into the next one.
      if (screen(e.text) === "normal") turn.settle();
    } else if (e.type === "risk") {
      this.showRisk(e.risk, e.text, turn);
      turn.settle();
    } else if (e.type === "say") {
      if (turn.reply) this.editReply(turn, { text: `${turn.reply.text} ${e.text}` });
      else {
        turn.reply = { who: "talab", text: e.text };
        this.set({ turns: [...this.state.turns, turn.reply] });
      }
      if (this.state.muted && !turn.audible) this.audible(turn);
    } else if (e.type === "caption") this.editReply(turn, { caption: e.text });
    else if (e.type === "game") {
      this.play(e.game);
    } else if (e.type === "urge") {
      this.urge = e.urge;
      turn.round = e.round === true;
      this.learnReason();
      if (e.quitline) this.set({ quitline: true });
    } else if (e.type === "voice_off") this.set({ note: "no_voice" });
    else if (e.type === "meta") turn.meta = e.meta;
    else if (e.type === "timing") this.set({ timings: [...this.state.timings, [e.step, e.ms]] });
  }

  private play(game: Game | null) {
    this.game = game;
    if (isRiddle(game) && !this.played.includes(game.id)) this.played = [...this.played, game.id];
  }

  private after(turn: Live) {
    this.asked++;
    if (this.state.phase === "redirect") return;
    // A caption that never came: show the words as they were spoken.
    if (turn.reply && !turn.reply.caption) this.editReply(turn, { caption: turn.reply.text });
    this.keep(turn);
    if (turn.round && this.state.phase !== "hearing") return this.roundSoon();
    if (turn.meta?.end && this.state.phase !== "hearing") return this.end();
    if (this.atTurnLimit()) {
      this.close();
      return this.set({ phase: "waiting", note: "limit" });
    }
    if (this.state.phase === "hearing") return; // already talking again
    void this.next();
  }

  /** What the model noted beside its reply. Also used when the reply was interrupted after the notes had arrived. */
  private keep(turn: Live) {
    const { meta } = turn;
    if (!meta || turn.kept) return;
    turn.kept = true;
    this.notes = meta.notes;
    if (meta.quitline) this.set({ quitline: true });
    const asked = this.state.search;
    const known = [...this.state.offers, ...meta.remember];
    const offers = known.filter((f, i) => known.findIndex((x) => x.text === f.text) === i).slice(-6);
    this.set({ offers, search: meta.search, ...(meta.search ? { result: null } : {}), noResult: false });
    if (!asked || meta.consent !== "yes" || meta.end) return;
    this.set({ search: asked });
    if (asked.topic !== "phone_limits") void this.lookUp();
  }

  private showRisk(risk: Risk, text: string, turn: Live | null = null) {
    this.quiet();
    this.ear.close(); // a phone call may need the microphone
    this.game = null;
    this.haltRound();
    const reply: Turn = { who: "talab", text };
    if (turn) turn.reply = reply;
    this.set({ phase: "redirect", risk, taken: false, note: "", search: null, result: null, nudge: false, outcome: null, turns: [...this.state.turns, reply] });
  }

  /** Three failures in a row: close the microphone, or every sound in the room would start, and perhaps pay for, another one. */
  private rest() {
    this.failures = 0;
    this.ear.close();
    this.set({ phase: "waiting", note: "down" });
  }

  private failed(turn: Live, code: string, input: Said, before: Live | null) {
    if (this.state.phase === "redirect") {
      this.live = null;
      return; // the words and numbers are on the screen
    }
    // Nothing was understood while Talab was talking: let Talab go on.
    if (code === "empty_audio" && before && this.live === turn) {
      return this.backTo(before);
    }
    if (!turn.audible) this.stopVoice();
    if (turn.reply) this.editReply(turn, { cut: true, caption: turn.reply.caption ?? turn.reply.text });
    if (this.live === turn) this.live = null;
    // The second part was not understood, but the first one was.
    if (input.lead && !turn.text && !this.state.risk) return void this.answerLocally(input.lead, "ready", true);
    // The speech could not be used, for example a sound too short to be a word. That is not the connection.
    if (code === "empty_audio" || (code === "bad_request" && !turn.text && !input.text)) {
      if (code === "bad_request" && ++this.failures >= 3) return this.rest();
      this.set({ note: "unclear" });
      return void this.next();
    }
    const lost = code === "lost" || code === "upstream" || code === "timeout" || code === "rate_limit" || code === "bad_request" || code === "too_large";
    if (!lost) this.hooks.onRefresh(); // out of credits or switched off
    const text = turn.text || input.text || "";
    if (text && !turn.reply) {
      // The words arrived but no answer did. Talab's ready-made ideas answer instead, and say so.
      this.answerLocally(text, lost && navigator.onLine ? "ready" : "down", true);
      return;
    }
    if (lost && ++this.failures >= 3) return this.rest();
    // Only a request that really broke off is called a lost connection.
    this.set({ note: code === "lost" ? "lost" : "down" });
    if (lost && navigator.onLine) void this.next();
    else {
      this.ear.close();
      this.set({ phase: "waiting" });
    }
  }

  // ---- Without the AI ----

  private answerLocally(text: string, note: NoteKey = "ready", shown = false) {
    const lang = asksLang(text, this.state.lang) ?? (this.hooks.fixed() ? this.state.lang : (fromText(text, this.state.lang) ?? this.state.lang));
    if (lang !== this.state.lang) this.hooks.onLang(lang);
    this.set({ lang, note, turns: shown ? this.state.turns : [...this.state.turns, { who: "user", text }] });
    const risk = screenIn(text, this.state.turns.filter((t) => t.who === "user").map((t) => t.text));
    if (risk !== "normal" && risk !== "medical_redirect") {
      const spoken = riskText(risk, lang);
      this.showRisk(risk, spoken.caption);
      return void this.sayOnDevice(spoken);
    }
    let say: Spoken;
    if (risk === "medical_redirect") say = riskText(risk, lang);
    else say = reworded(this.think(text, lang), lang, this.state.turns.filter((t) => t.who === "talab").map((t) => t.text));
    this.set({ turns: [...this.state.turns, { who: "talab", text: say.speech, caption: say.caption }], canReplay: false });
    const round = this.roundNext;
    this.roundNext = false;
    void this.sayOnDevice(say).then((mine) => mine && this.state.phase !== "redirect" && void (round ? this.roundSoon() : this.next()));
  }

  /** The same careful rules as on the server, then the ready-made ideas. */
  private think(text: string, lang: Lang): Spoken {
    const decided = coach(text, { urge: this.urge, game: this.game, played: this.played, spoke: this.state.turns.some((t) => t.who === "talab") }, lang);
    if (decided) {
      this.urge = decided.urge;
      this.roundNext = decided.round === true;
      this.learnReason();
      this.play(decided.game);
      if (decided.quitline) this.set({ quitline: true });
      if (isHarmful(this.urge.what)) this.local = { ...this.local, craving: this.urge.what, trigger: this.urge.trigger, asked: null };
      return decided.say;
    }
    this.urge = follow(text, this.urge);
    this.game = waiting(this.game, text);
    // Another game needs the AI. Without it, one of Talab's own takes its place.
    if (!saysBye(text) && (opening(text, { urge: this.urge, game: this.game }) || this.game?.id === "any")) {
      const next = ownGame(this.urge, this.played, lang);
      this.urge = { ...this.urge, no: this.urge.no.filter((x) => x !== "game") };
      this.play(next.game);
      return next.say;
    }
    const { game } = this;
    const earlier = this.state.turns.filter((t) => t.who === "talab").map((t) => t.text);
    const kind = comfort(text, lang, earlier);
    if (kind) {
      this.play(null);
      return kind;
    }
    const chat = namesHarm(text) || saysBye(text) ? null : asksLang(text, lang) ? both(lang, (s) => s.hello) : smallTalk(text, lang);
    if (chat && !earlier.at(-1)?.includes(chat.speech)) {
      if (game) this.play(null);
      return chat;
    }
    // Their goal and limits first; the general ideas only when nothing is known.
    if (!game && !saysBye(text) && !PERSON.test(normalize(text)) && !isHarmful(this.urge.what)) {
      const fits = fitting(this.urge, lang);
      if (fits) {
        this.urge = fits.urge;
        return fits.say;
      }
    }
    const { say, state } = companion(text, { ...this.local, game: isRiddle(game) ? game : null, played: this.played }, lang);
    this.local = state;
    // The city and number games wait while something else is talked about.
    if (!game || isRiddle(game) || state.game) this.play(state.game);
    const harm = isHarmful(this.urge.what) || (namesHarm(text) && !aboutThem(text) && !notWanted(text));
    if (mayPass(say.speech, this.urge, harm, lang) && mayPass(say.caption, this.urge, harm, lang) && !misfit(say.caption, this.urge)) return say;
    const other = instead(this.urge, harm, lang, earlier, !game);
    this.urge = other.urge;
    if (other.game) this.play(other.game);
    return other.say;
  }

  /** The phone's own voice, if it has one for this language. Resolves true if nothing else took over. */
  private async sayOnDevice({ speech }: Spoken): Promise<boolean> {
    const run = ++this.voiceRun;
    const voice = this.state.muted ? null : deviceVoice(this.state.lang);
    if (this.state.phase !== "redirect") this.set({ phase: voice ? "speaking" : "waiting" });
    this.ear.mode = "deaf";
    if (voice) await speakOnDevice(voice, speech, () => {});
    return run === this.voiceRun;
  }

  // ---- The one-minute round, and what came of it ----

  /** After the words before it were heard, or with the voice off had time to be read. */
  private roundSoon() {
    this.ear.close();
    const { stops } = this;
    this.set({ phase: "waiting", nudge: false });
    const silent = this.state.muted || this.state.note === "no_voice" || (!this.player.hasSound && !deviceVoice(this.state.lang));
    setTimeout(() => stops === this.stops && !this.live && this.state.phase === "waiting" && this.startRound(), silent ? 3000 : 300);
  }

  startRound() {
    void this.player.unlock().catch(() => {});
    if (!this.active) this.reset();
    this.cutIn();
    this.quiet();
    this.ear.close();
    const { urge } = this;
    const known = categoryOf(urge.what) === "tobacco";
    this.roundFor = { product: known ? urge.what : "unknown", trigger: urge.trigger };
    this.urge = { ...urge, what: known ? urge.what : "tobacco", said: [...urge.said.filter((x) => x !== "first" && x !== "round"), "first", "round"] };
    this.game = null;
    const steps = roundSteps(this.roundFor.product, urge.no, seated(urge));
    this.roundAt = performance.now();
    this.set({ phase: "round", round: { left: ROUND_S, steps, step: 0 }, outcome: null, note: "", nudge: false, search: null, result: null, noResult: false });
    this.enter(steps[0]);
    this.stopClock = every(200, () => {
      const { round } = this.state;
      if (!round) return;
      const gone = (performance.now() - this.roundAt) / 1000;
      if (gone >= ROUND_S) return this.finishRound(true);
      const left = Math.ceil(ROUND_S - gone);
      const step = steps.findLastIndex((x) => x.from <= gone);
      if (left === round.left && step === round.step) return;
      this.set({ round: { left, steps, step } });
      if (step !== round.step) this.enter(steps[step]);
    });
  }
  private enter(step: RoundStep) {
    this.player.cue("step");
    const voice = this.state.muted ? null : deviceVoice(this.state.lang);
    this.voiceRun++;
    if (voice) void speakOnDevice(voice, roundText(step.id, this.state.lang).speech, () => {});
  }
  /** Stops the clock. Whatever comes next decides on the phase. */
  private haltRound(done = false) {
    this.stopClock?.();
    this.stopClock = null;
    if (!this.state.round) return;
    stopDeviceVoice();
    this.set({ round: null, outcome: { ...this.roundFor, round: done } });
  }
  finishRound(done = false) {
    if (!this.state.round) return;
    this.haltRound(done);
    this.tell(careText(this.state.lang, (c) => c.ask));
  }
  /** A fixed line, said by the phone. Then it is the person's turn. */
  private tell(say: Spoken) {
    this.quiet();
    this.set({ turns: [...this.state.turns, { who: "talab", text: say.speech, caption: say.caption }], canReplay: false, note: "" });
    void this.sayOnDevice(say).then((mine) => mine && this.state.phase !== "redirect" && void this.next());
  }

  private log(outcome: Outcome) {
    const { outcome: open } = this.state;
    if (!open) return;
    const entry = newEntry({ ...open, outcome });
    this.logged = entry.trigger === "unknown" ? entry.id : "";
    this.hooks.onLog(entry);
    this.set({ outcome: null });
  }
  /** The reason came up only afterwards: it is added to the entry. */
  private learnReason() {
    if (!this.logged || this.urge.trigger === "unknown") return;
    this.hooks.onReason(this.logged, toReason(this.urge.trigger));
    this.logged = "";
  }
  /** Tapped below the round. */
  setOutcome(outcome: Outcome) {
    if (!this.state.outcome) return;
    const { lang } = this.state;
    this.cutIn();
    this.log(outcome);
    const said = [...this.urge.said];
    const parts = [outcome === "resisted" ? careText(lang, (c) => c.lineRes) : outcome === "partly" ? careText(lang, (c) => c.linePart) : coachText(lang, "slip")];
    if (outcome === "partly") said.push("offer");
    else if (this.logged && !said.includes("why")) {
      parts.push(both(lang, (s) => s.askWhy)); // the one question, if it was never asked
      said.push("why");
    }
    this.urge = { ...this.urge, said: said.slice(-14) };
    this.set({ quitline: outcome === "used" });
    this.tell({ caption: parts.map((p) => p.caption).join(" "), speech: parts.map((p) => p.speech).join(" ") });
  }

  // ---- Looking something up ----

  async lookUp(device?: Device) {
    const { search, lang } = this.state;
    if (!search || this.state.searching) return;
    const body =
      search.topic === "ideas" ? { topic: "ideas", query: search.query, lang }
      : search.topic === "resources" ? { topic: "resources", subject: search.query, lang }
      : { topic: "phone_limits", device: device ?? "Android", lang };
    this.set({ searching: true, noResult: false });
    let result: ResearchResponse | null = null;
    try {
      const res = await fetch("/api/research", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(28_000) });
      if (res.ok) result = await res.json();
    } catch { /* shown below */ }
    if (this.state.search !== search) return this.set({ searching: false });
    this.found = !!result;
    this.set({ searching: false, result, noResult: !result, search: search.topic === "phone_limits" ? search : null });
  }
  closeSearch() {
    this.set({ search: null, result: null, noResult: false });
  }
}

export const micPossible = () => typeof window !== "undefined" && canListen();
