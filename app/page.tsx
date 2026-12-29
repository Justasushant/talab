"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { Conversation, micPossible, type Consent, type State } from "@/lib/conversation.ts";
import { DEVICES, MANUALS } from "@/lib/guides.ts";
import { loadLog, OUTCOMES, saveLog, streak, type Entry } from "@/lib/journal.ts";
import { cleanFacts } from "@/lib/facts.ts";
import { fromDevice, isLang, LANG_IDS, LANGS, type Lang } from "@/lib/lang.ts";
import { isLook, LOOK_NAMES, LOOKS, type Look } from "@/lib/looks.ts";
import { add, clear, EMPTY, load, save, type Memory } from "@/lib/memory.ts";
import { quitlineStatus } from "@/lib/quitline.ts";
import { CARE } from "@/lib/strings/care.ts";
import { STRINGS, type Strings } from "@/lib/strings/index.ts";
import { MEMORY_KINDS, type Risk } from "@/lib/types.ts";
import { Blob as VoiceBlob, type Mood } from "./blob.tsx";
import { CravingLog, outcomeName } from "./log.tsx";
import { CallLink, Dialog, HelpLines, Icon, Switch } from "./ui.tsx";

const CONSENT_KEY = "talab-consent-v3"; // "hands" or "tap"; missing: never asked, or no
const LANG_KEY = "talab-lang"; // a language, or missing for auto
const LAST_LANG_KEY = "talab-lang-last"; // what auto last switched to
const LOOK_KEY = "talab-look";
const MUTE_KEY = "talab-muted";
const CAPTIONS_KEY = "talab-captions";

const POLICY = (name: string) => <a href="https://www.sarvam.ai/privacy-policy" target="_blank" rel="noreferrer">{name}</a>;

// Storage can be blocked. The app must work without it.
function read(key: string) {
  try { return localStorage.getItem(key); } catch { return null; }
}
function write(key: string, value: string | null) {
  try { value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value); } catch { /* keep going without it */ }
}

const MOOD: Record<State["phase"], Mood> = {
  home: "idle", opening: "idle", listening: "listening", hearing: "listening", thinking: "thinking",
  speaking: "speaking", waiting: "idle", paused: "rest", round: "speaking", redirect: "rest", done: "rest",
};
const RISK_LINES: Record<Exclude<Risk, "medical_redirect">, ("emergency" | "counsel" | "emotional" | "women" | "child")[]> = {
  urgent: ["emergency"], danger: ["emergency"], violence: ["emergency"], abuse: ["emergency", "women", "child"], self_harm: ["emotional", "emergency"], withdrawal: ["emergency", "counsel"],
  substance_support: ["counsel", "emergency"], eating_disorder: ["emotional"],
};
const riskTitle = (t: Strings, risk: Risk) =>
  ({ urgent: t.urgentTitle, danger: t.dangerTitle, violence: t.dangerTitle, abuse: t.support.title, self_harm: t.selfHarmTitle, withdrawal: t.withdrawalTitle, substance_support: t.support.title, eating_disorder: t.eatingTitle, medical_redirect: "" })[risk];

/** Arrow keys move and choose inside a group of options, and Tab passes the group in one step. */
function onArrow(e: KeyboardEvent<HTMLElement>) {
  const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
  if (!step) return;
  e.preventDefault();
  const all = [...e.currentTarget.querySelectorAll<HTMLElement>("[role=radio]")];
  const next = all[(all.indexOf(e.target as HTMLElement) + step + all.length) % all.length];
  next?.focus();
  next?.click();
}

type Sheet = "" | "consent" | "type" | "help" | "settings" | "privacy" | "memory" | "chat" | "log";

export default function Home() {
  const [auto, setAuto] = useState(true);
  const [look, setLook] = useState<Look>("dots");
  const [captions, setCaptions] = useState(true);
  const [memory, setMemory] = useState<Memory>(EMPTY);
  const [log, setLog] = useState<Entry[]>([]);
  const logRef = useRef(log);
  const [sheet, setSheet] = useState<Sheet>("");
  const [draft, setDraft] = useState("");
  const [now, setNow] = useState<Date | null>(null);
  const [showTimings, setShowTimings] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [rejected, setRejected] = useState(false);
  const [sure, setSure] = useState(false);
  const autoRef = useRef(true);
  const memoryRef = useRef(memory);
  const pending = useRef<"voice" | "text">("voice"); // what the consent question interrupted
  const main = useRef<HTMLElement>(null);

  const speakIn = (lang: Lang) => {
    document.documentElement.lang = lang === "hinglish" ? "hi-Latn" : LANGS[lang].locale;
  };
  const storeLog = (next: Entry[]) => {
    try { next = saveLog(localStorage, next); setSaveFailed(false); } catch { setSaveFailed(true); }
    setLog((logRef.current = next));
  };
  const talk = useRef<Conversation | null>(null);
  const refresh = useCallback(async () => {
    const off = { ai: false, search: false, turnLimit: 0 };
    const server = await fetch("/api/status", { cache: "no-store", signal: AbortSignal.timeout(6000) }).then((r) => (r.ok ? r.json() : off)).catch(() => off);
    talk.current?.set({ server });
  }, []);
  talk.current ??= new Conversation({
    memory: () => memoryRef.current,
    fixed: () => !autoRef.current,
    onLang: (lang) => { speakIn(lang); write(LAST_LANG_KEY, lang); },
    onRefresh: () => void refresh(),
    onLog: (entry) => void storeLog([entry, ...logRef.current]),
    onReason: (id, trigger) => void storeLog(logRef.current.map((e) => (e.id === id && e.trigger === "unknown" ? { ...e, trigger } : e))),
  });
  const c = talk.current;
  const s = useSyncExternalStore(c.subscribe, c.snapshot, c.snapshot);
  const t = STRINGS[s.lang];
  const care = CARE[s.lang];

  useEffect(() => {
    // Browser-only state, read once after hydration.
    const fixed = read(LANG_KEY);
    const last = read(LAST_LANG_KEY);
    const lang = isLang(fixed) ? fixed : isLang(last) ? last : fromDevice(navigator.languages);
    autoRef.current = !isLang(fixed);
    setAuto(autoRef.current);
    speakIn(lang);
    const agreed = read(CONSENT_KEY);
    c.set({ lang, consent: agreed === "hands" || agreed === "tap" ? agreed : null, online: navigator.onLine });
    c.mute(read(MUTE_KEY) === "yes");
    const saved = read(LOOK_KEY);
    if (isLook(saved)) setLook(saved);
    setCaptions(read(CAPTIONS_KEY) !== "no");
    try { setMemory((memoryRef.current = load(localStorage))); } catch { /* storage blocked */ }
    try { setLog((logRef.current = loadLog(localStorage))); } catch { /* storage blocked */ }
    setShowTimings(new URLSearchParams(location.search).has("latency"));
    setNow(new Date());
    void refresh();

    const tick = setInterval(() => setNow(new Date()), 30_000);
    const net = () => {
      c.set({ online: navigator.onLine });
      if (navigator.onLine) void refresh();
    };
    // Hands-free talk goes on behind another tab (see `consent3`).
    const hide = () => c.visible(!document.hidden);
    const leave = () => c.leave();
    addEventListener("online", net);
    addEventListener("offline", net);
    addEventListener("pagehide", leave);
    document.addEventListener("visibilitychange", hide);
    return () => {
      clearInterval(tick);
      removeEventListener("online", net);
      removeEventListener("offline", net);
      removeEventListener("pagehide", leave);
      document.removeEventListener("visibilitychange", hide);
      c.close();
    };
  }, [c, refresh]);

  // Move keyboard and screen reader users to what is new.
  useEffect(() => {
    if (s.phase === "redirect" || s.phase === "done") main.current?.focus({ preventScroll: true });
    if (s.phase === "redirect") scrollTo({ top: 0 });
  }, [s.phase]);

  // The button that was used may be gone now. Keep keyboard and screen reader users near it.
  useEffect(() => {
    const later = setTimeout(() => {
      const at = document.activeElement;
      if (at && at !== document.body && at.tagName !== "DIALOG") return;
      const title = document.querySelector<HTMLElement>("dialog[open] h2");
      if (title) title.tabIndex = -1;
      if (title || s.phase !== "home") (title ?? main.current)?.focus({ preventScroll: true });
    }, 80);
    return () => clearTimeout(later);
  }, [s.phase, s.offers, s.taken, s.search, sheet, sure, memory]);

  // Larger text or a small screen: bring the question up from behind the buttons.
  useEffect(() => {
    if (s.search || s.result) document.querySelector(".card")?.scrollIntoView({ block: "end" });
  }, [s.search, s.result]);

  const store = (next: Memory) => {
    let ok = true;
    try { next = save(localStorage, next); } catch { ok = false; }
    setSaveFailed(!ok);
    setMemory((memoryRef.current = next));
    return ok;
  };

  // ---- Actions ----

  const canUseAi = !!s.server?.ai && s.online;
  const open = (name: Sheet) => {
    setSure(false);
    setRejected(false);
    if (name === "type") c.startTyping();
    setSheet(name);
  };
  const shut = (name: Sheet) => () => {
    setSheet((x) => (x === name ? "" : x));
    if (name === "type") c.stopTyping();
  };
  const agree = (consent: Consent) => {
    c.set({ consent });
    write(CONSENT_KEY, consent);
  };

  /** Log, memory, settings and the consent itself. */
  const wipe = () => {
    c.end();
    try { Object.keys(localStorage).filter((k) => k.startsWith("talab-")).forEach((k) => localStorage.removeItem(k)); } catch { /* nothing was stored */ }
    location.reload();
  };

  const busy = !s.server || s.phase === "opening" || s.phase === "thinking";
  function onOrb() {
    if (busy) return;
    const starting = ["home", "done", "waiting", "paused"].includes(s.phase);
    if (starting && s.note === "limit") c.end();
    if (starting && (!canUseAi || !micPossible())) {
      open("type");
      if (canUseAi) c.set({ note: "unsupported" });
    } else if (starting && !s.consent) {
      pending.current = "voice";
      open("consent");
    } else c.tap();
  }
  function submit() {
    const text = draft.trim();
    if (!text || !s.server) return;
    if (canUseAi && !s.consent && !declined.current) {
      pending.current = "text";
      return open("consent");
    }
    setDraft("");
    setSheet("");
    c.type(text);
  }
  const declined = useRef(false); // said no to the AI for now: do not ask again after every sentence
  function answerConsent(consent: Consent) {
    declined.current = !consent;
    agree(consent);
    setSheet("");
    if (pending.current === "text") {
      const text = draft.trim();
      setDraft("");
      c.type(text);
    } else if (consent) c.tap();
    else open("type");
  }
  const chooseLang = (next: Lang | "auto") => {
    autoRef.current = next === "auto";
    setAuto(autoRef.current);
    write(LANG_KEY, next === "auto" ? null : next);
    if (next === "auto") return;
    speakIn(next);
    c.set({ lang: next });
  };

  // ---- What is on the screen ----

  const { phase } = s;
  const last = s.turns.at(-1);
  const reply = last?.who === "talab" ? last : null;
  const line = useMemo(() => (now ? quitlineStatus(now, s.lang) : null), [now, s.lang]);
  const status =
    s.nudge ? t.nudge
    : phase === "home" ? (!s.online ? t.offline : s.server && !s.server.ai ? t.tapType : t.tap)
    : phase === "opening" ? t.opening
    : phase === "listening" || phase === "hearing" ? t.listening
    : phase === "thinking" ? t.wait
    : phase === "speaking" ? (s.consent === "hands" && s.micOpen ? t.talking : "")
    : phase === "waiting" ? (s.note === "limit" ? "" : t.yourTurn)
    : phase === "paused" ? t.paused : "";
  const orbLabel = { home: `${t.hello} ${status}`, done: t.start, hearing: t.send, listening: t.listening, speaking: t.talking, waiting: t.yourTurn, paused: t.goOn, round: t.tap, opening: t.opening, thinking: t.wait, redirect: "" }[phase];
  // Without sound the words are the only way to follow, so they are always shown then.
  const words = !!s.round || !!s.outcome || captions || s.muted || !s.consent || s.note === "no_voice" || !!s.note;
  // In Hinglish the words are spoken from Devanagari. The Roman line follows a moment later.
  const shown = s.round ? care[s.round.steps[s.round.step].id] : reply && (reply.caption ?? (s.lang === "hinglish" && phase !== "waiting" && phase !== "paused" ? "" : reply.text));
  const calls = s.risk && s.risk !== "medical_redirect" ? RISK_LINES[s.risk] : [];
  const looking = s.search || s.searching || s.result || s.noResult;

  return (
    <div className="app">
      <header>
        <h1 className="wordmark"><img src="/talab-logo.svg" alt="" />Talab</h1>
        <div>
          {s.turns.length > 0 && <button className="icon" onClick={() => open("chat")} aria-label={t.chat}><Icon name="chat" /></button>}
          <button className="icon" onClick={() => open("log")} aria-label={care.log}><Icon name="log" /></button>
          <button className="icon" onClick={() => open("settings")} aria-label={t.settings}><Icon name="menu" /></button>
        </div>
      </header>

      <main ref={main} tabIndex={-1} data-view={phase}>
        {phase === "redirect" && s.risk ? (
          <section className={`redirect ${s.risk}`}>
            <h2>{riskTitle(t, s.risk)}</h2>
            <p className="reply" role="alert">{s.taken ? t.support.takenText : (reply?.caption ?? reply?.text)}</p>
            <div className="calls">
              {(s.taken ? (["emergency", "counsel"] as const) : calls).map((x, i) => <CallLink key={x} t={t} line={x} className={x === "emergency" ? "primary urgent" : i ? "secondary" : "primary"} />)}
            </div>
            {s.risk === "substance_support" && (
              <div className="actions">
                <button className="secondary" onClick={() => c.redirect("urgent")}>{t.support.danger}</button>
                {!s.taken && <button className="secondary" onClick={() => c.setTaken()}>{t.support.taken}</button>}
                {!s.taken && <button className="secondary" onClick={() => c.keepTalking()}>{t.support.safe}</button>}
              </div>
            )}
            {s.risk !== "substance_support" && s.risk !== "urgent" && <button className="text" onClick={() => c.keepTalking()}>{t.keepTalking}</button>}
          </section>
        ) : (
          <>
            {(phase === "home" || (s.turns.length === 0 && phase !== "done")) && <h2>{t.hello}</h2>}
            {phase === "done" && <h2>{t.bye}</h2>}

            <button className="orb" onClick={onOrb} aria-disabled={busy} aria-label={orbLabel}>
              <VoiceBlob look={look} mood={MOOD[phase]} getLevel={c.level} />
              {["home", "done", "waiting", "paused"].includes(phase) && <span className="knob"><Icon name={canUseAi || !s.server ? "mic" : "keyboard"} /></span>}
              {s.round && <span className="knob count" role="timer" aria-live="off">{s.round.left}</span>}
            </button>

            <p className="status" role="status" data-testid="status">{status}</p>
            {s.note && <p className={s.note === "ready" ? "fine" : "note"} role={s.note === "ready" ? "status" : "alert"}>{t.notes[s.note]}</p>}
            {last?.who === "user" && phase === "thinking" && words && <p className="heard">“{last.text}”</p>}
            {words && shown && phase !== "done" && <p className="reply" aria-hidden="true" data-testid="reply">{shown}</p>}
            {/* Always there, because many screen readers miss a live region that arrives together with its text. */}
            <p className="sr" aria-live="polite">{words && shown && phase !== "done" ? shown : ""}</p>

            {phase === "home" && streak(log) > 0 && <button className="text" onClick={() => open("log")}>{care.streak.replace("{n}", String(streak(log)))}</button>}
            {s.round && <button className="secondary stop" onClick={() => c.finishRound()}>{care.early}</button>}
            {s.outcome && phase !== "done" && (
              <section className="card" data-testid="outcome" aria-label={care.ask}>
                <div className="actions answers">{OUTCOMES.map((o) => <button key={o} className="secondary" onClick={() => c.setOutcome(o)}>{outcomeName(care, o)}</button>)}</div>
              </section>
            )}
            {saveFailed && phase !== "done" && sheet === "" && <p className="note" role="alert">{t.notes.no_storage}</p>}

            {s.quitline && phase !== "done" && (
              <div className="quitline">
                <CallLink t={t} line="quitline" className="secondary" />
                {line && <p className={line.open ? "open" : "closed"}>{line.label}</p>}
              </div>
            )}

            {looking && phase !== "done" && (
              <section className="card" data-testid="search">
                {s.search?.topic === "phone_limits" ? (
                  <>
                    <h3>{t.guides}</h3>
                    <ul className="links">{DEVICES.map((d) => <li key={d}><a href={MANUALS[d]} target="_blank" rel="noreferrer">{d}</a></li>)}</ul>
                    {s.server?.search && !s.result && !s.searching && (
                      <>
                        <p className="fine">{t.searchAsk} {t.searchNote}</p>
                        <div className="chips">{DEVICES.map((d) => <button key={d} onClick={() => void c.lookUp(d)}>{d}</button>)}</div>
                      </>
                    )}
                  </>
                ) : s.search && !s.searching && (
                  <>
                    <h3>{t.searchAsk}</h3>
                    <p className="query">{s.search.query.replaceAll("_", " ")}</p>
                    <p className="fine">{t.searchNote}</p>
                  </>
                )}
                {s.searching && <p role="status">{t.searching}</p>}
                {s.noResult && <p role="status">{t.noResult}</p>}
                {s.result && (
                  <details>
                    <summary>{t.found}</summary>
                    <p className="found" lang="">{s.result.text}</p>
                    <h3>{t.sources}</h3>
                    <ol className="links">{s.result.sources.map((x) => <li key={x.url}><a href={x.url} target="_blank" rel="noreferrer">{x.title}</a></li>)}</ol>
                    {/* Google's own suggestion chips, exactly as delivered. The frame cannot run scripts or see this page. */}
                    {s.result.suggestions && <iframe title="Google" sandbox="allow-popups allow-popups-to-escape-sandbox" referrerPolicy="no-referrer" srcDoc={s.result.suggestions} />}
                  </details>
                )}
                {!s.searching && (
                  <div className="actions">
                    <button className="secondary" onClick={() => c.closeSearch()}>{s.search && s.search.topic !== "phone_limits" && !s.noResult ? t.no : t.close}</button>
                    {s.search && s.search.topic !== "phone_limits" && !s.noResult && <button className="primary" onClick={() => void c.lookUp()}>{t.yes}</button>}
                  </div>
                )}
              </section>
            )}

            {phase === "done" && s.offers.length > 0 && (
              <section className="card" data-testid="remember">
                <h3>{t.rememberAsk}</h3>
                <ul className="offers">
                  {s.offers.map((f) => (
                    <li key={f.text}><span><small>{t.kinds[f.kind]}</small>{f.text}</span>
                      <button className="icon" aria-label={`${t.remove}: ${f.text}`} onClick={() => c.set({ offers: s.offers.filter((x) => x !== f) })}><Icon name="close" /></button></li>
                  ))}
                </ul>
                <p className="fine">{t.rememberNote}</p>
                <div className="actions">
                  <button className="secondary" onClick={() => c.set({ offers: [] })}>{t.noSave}</button>
                  <button className="primary" onClick={() => {
                    const old = !memory.on && memory.items.length > 0; // saving switches the older items on too: show them
                    if (!store(add(memoryRef.current, s.offers))) return;
                    c.set({ offers: [] });
                    if (old) open("memory");
                  }}>{t.save}</button>
                </div>
                {saveFailed && <p className="note" role="alert">{t.notes.no_storage}</p>}
              </section>
            )}
            {showTimings && s.timings.length > 0 && <dl className="timings">{s.timings.map(([step, ms], i) => <div key={i}><dt>{step.replaceAll("_", " ")}</dt><dd>{ms} ms</dd></div>)}</dl>}
          </>
        )}
      </main>

      <div className="bottom">
        {s.micOpen && <button className="mic" onClick={() => c.pause()}><span><Icon name="mic" />{t.micOn}<b>{t.close}</b></span></button>}
        <div className="dock">
          {phase !== "redirect" && <button onClick={() => open("type")}><i><Icon name="keyboard" /></i>{t.typeInstead}</button>}
          {(phase === "home" || phase === "done") && <button onClick={() => c.startRound()}><i><Icon name="timer" /></i>{care.min}</button>}
          {c.active && phase !== "redirect" && (
            <>
              <button aria-pressed={s.muted} onClick={() => { c.mute(!s.muted); write(MUTE_KEY, s.muted ? "no" : "yes"); }}><i><Icon name={s.muted ? "muted" : "sound"} /></i>{s.muted ? t.unmute : t.mute}</button>
              {s.canReplay && ["listening", "waiting", "paused"].includes(phase) && <button onClick={() => c.replay()}><i><Icon name="replay" /></i>{t.replay}</button>}
            </>
          )}
          {c.active && <button className="end" onClick={() => c.end()}><i><Icon name="close" /></i>{t.end}</button>}
        </div>
        <footer>
          <button onClick={() => open("help")}><Icon name="phone" />{t.help}</button>
          {phase !== "redirect" && phase !== "done" && calls[0] && <CallLink t={t} line={calls[0]} />}
        </footer>
        {(phase === "home" || phase === "done") && <p className="fine">{t.priv3}</p>}
      </div>

      <Dialog open={sheet === "type"} title={reply && shown ? shown : t.hello} onClose={shut("type")}>
        <form className="composer" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <textarea rows={1} maxLength={600} value={draft} aria-label={t.typeInstead} autoComplete="off" enterKeyHint="send" autoFocus
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return;
              e.preventDefault();
              submit();
            }} />
          <button className="send" disabled={!draft.trim() || !s.server} aria-label={t.send}><Icon name="up" /></button>
        </form>
      </Dialog>

      <Dialog open={sheet === "consent"} title={t.consentTitle} onClose={shut("consent")}>
        <p>{t.consent1}</p>
        <p>{t.consent3}</p>
        <p>{t.consent2}</p>
        <p>{POLICY(t.policy)}</p>
        <div className="stack">
          <button className="primary" onClick={() => answerConsent("hands")}>{t.start}</button>
          <button className="secondary" onClick={() => answerConsent("tap")}>{t.eachTime}</button>
          <button className="text" onClick={() => answerConsent(null)}>{t.noAi}</button>
        </div>
      </Dialog>

      <Dialog open={sheet === "help"} title={t.helpTitle} onClose={shut("help")}>
        <HelpLines t={t} lang={s.lang} quitline={line} />
        <div className="actions"><button className="secondary" onClick={() => setSheet("")}>{t.close}</button></div>
      </Dialog>

      <Dialog open={sheet === "log"} title={care.log} onClose={shut("log")}>
        <CravingLog lang={s.lang} t={t} log={log} now={now?.getTime() ?? 0} onChange={storeLog} />
        {saveFailed && <p className="note" role="alert">{t.notes.no_storage}</p>}
        <div className="actions">
          {log.length > 0 && (sure
            ? <><button className="secondary" onClick={() => setSure(false)}>{t.keep}</button><button className="primary urgent" onClick={() => { storeLog([]); setSure(false); }}>{t.removeAll}</button></>
            : <button className="secondary" onClick={() => setSure(true)}>{t.removeAll}</button>)}
          {!sure && <button className="primary" onClick={() => setSheet("")}>{t.close}</button>}
        </div>
      </Dialog>

      <Dialog open={sheet === "chat"} title={t.chat} onClose={shut("chat")}>
        <ol className="chat">
          {s.turns.map((x, i) => <li key={i} className={x.who}><small>{x.who === "user" ? t.you : "Talab"}</small><p>{x.caption ?? x.text}{x.cut ? " …" : ""}</p></li>)}
        </ol>
        <div className="actions"><button className="secondary" onClick={() => setSheet("")}>{t.close}</button></div>
      </Dialog>

      <Dialog open={sheet === "settings"} title={t.settings} onClose={shut("settings")}>
        {s.consent && <Switch label={t.handsFree} hint={t.handsFreeHint} on={s.consent === "hands"} onChange={(on) => agree(on ? "hands" : "tap")} />}
        <Switch label={t.captions} on={captions} onChange={(on) => { setCaptions(on); write(CAPTIONS_KEY, on ? "yes" : "no"); }} />
        <div className="actions">
          <button className="secondary" onClick={() => open("memory")}>{t.memory}</button>
          <button className="secondary" onClick={() => open("privacy")}>{t.privacy}</button>
        </div>
        <h3>{t.language}</h3>
        <div className="langs" role="radiogroup" aria-label={t.language} onKeyDown={onArrow}>
          <button className="auto" role="radio" aria-checked={auto} tabIndex={auto ? 0 : -1} onClick={() => chooseLang("auto")}><b>{t.auto}</b><span>{t.autoHint}</span></button>
          {LANG_IDS.map((id) => <button key={id} role="radio" aria-checked={!auto && s.lang === id} tabIndex={!auto && s.lang === id ? 0 : -1} lang={id === "hinglish" ? "hi-Latn" : LANGS[id].locale} onClick={() => chooseLang(id)}>{LANGS[id].name}</button>)}
        </div>
        <h3>{t.look}</h3>
        <div className="chips" role="radiogroup" aria-label={t.look} onKeyDown={onArrow}>
          {LOOKS.map((x) => <button key={x} role="radio" aria-checked={look === x} tabIndex={look === x ? 0 : -1} onClick={() => { setLook(x); write(LOOK_KEY, x); }}>{LOOK_NAMES[x]}</button>)}
        </div>
        <div className="preview"><VoiceBlob look={look} mood="idle" getLevel={c.level} /></div>
        <div className="actions"><button className="primary" onClick={() => setSheet("")}>{t.close}</button></div>
      </Dialog>

      <Dialog open={sheet === "memory"} title={t.memory} onClose={shut("memory")}>
        <Switch label={t.memoryOn} hint={t.memoryHint} on={memory.on} onChange={(on) => store({ ...memory, on })} />
        {saveFailed && <p className="note" role="alert">{t.notes.no_storage}</p>}
        {rejected && <p className="note" role="alert">{t.notes.not_saved}</p>}
        {memory.items.length === 0 ? <p className="fine">{t.memoryEmpty}</p> : (
          <>
            {MEMORY_KINDS.filter((k) => memory.items.some((i) => i.kind === k)).map((k) => (
              <section key={k} className="kind">
                <h3>{t.kinds[k]}</h3>
                {memory.items.filter((i) => i.kind === k).map((i) => (
                  <div key={i.id} className="item">
                    <input key={i.text} defaultValue={i.text} maxLength={90} aria-label={t.kinds[k]}
                      onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
                      onBlur={(e) => {
                        const text = e.currentTarget.value.trim();
                        const refused = !!text && cleanFacts([{ kind: i.kind, text }]).length === 0;
                        setRejected(refused);
                        if (!text || refused || text === i.text) return void (e.currentTarget.value = i.text);
                        store({ ...memory, items: memory.items.map((x) => (x.id === i.id ? { ...x, text } : x)) });
                      }} />
                    <button className="icon" aria-label={`${t.remove}: ${i.text}`} onClick={() => store({ ...memory, items: memory.items.filter((x) => x.id !== i.id) })}><Icon name="close" /></button>
                  </div>
                ))}
              </section>
            ))}
          </>
        )}
        <p className="fine">{t.rememberNote}</p>
        <div className="actions">
          {memory.items.length > 0 && (sure
            ? <><button className="secondary" onClick={() => setSure(false)}>{t.keep}</button>
                <button className="primary urgent" onClick={() => { try { setMemory((memoryRef.current = clear(localStorage))); } catch { setSaveFailed(true); } setSure(false); }}>{t.removeAll}</button></>
            : <button className="secondary" onClick={() => setSure(true)}>{t.removeAll}</button>)}
          {!sure && <button className="primary" onClick={() => setSheet("")}>{t.close}</button>}
        </div>
      </Dialog>

      <Dialog open={sheet === "privacy"} title={t.privacy} onClose={shut("privacy")}>
        <p>{t.priv1}</p>
        <p>{care.priv}</p>
        <p>{t.priv2}</p>
        <p>{t.priv3}</p>
        <p>{POLICY(t.policy)}</p>
        <div className="actions">
          {s.consent && <button className="secondary" onClick={() => { c.end(); agree(null); setSheet(""); }}>{t.revoke}</button>}
          {sure ? <><button className="secondary" onClick={() => setSure(false)}>{t.keep}</button><button className="primary urgent" onClick={wipe}>{t.removeAll}</button></>
            : <button className="secondary" onClick={() => setSure(true)}>{care.wipe}</button>}
          {!sure && <button className="primary" onClick={() => setSheet("")}>{t.ok}</button>}
        </div>
      </Dialog>
    </div>
  );
}
