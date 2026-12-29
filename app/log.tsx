"use client";

import { ENOUGH, insights, OUTCOMES, PRODUCTS, REASONS, streak, type Entry, type Outcome } from "@/lib/journal.ts";
import { CARE, type Care } from "@/lib/strings/care.ts";
import { LANGS, type Lang } from "@/lib/lang.ts";
import type { Strings } from "@/lib/strings/index.ts";
import { Icon } from "./ui.tsx";

export const outcomeName = (c: Care, o: Outcome) => ({ resisted: c.res, partly: c.part, used: c.used })[o];
const local = (at: number) => new Date(at - new Date(at).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

/** What the last seven days show, and every entry, open to change. Nothing here leaves the device. */
export function CravingLog({ lang, t, log, now, onChange }: { lang: Lang; t: Strings; log: Entry[]; now: number; onChange: (log: Entry[]) => void }) {
  const c = CARE[lang];
  const week = insights(log, now);
  const row = streak(log);
  const edit = (id: string, part: Partial<Entry>) => onChange(log.map((e) => (e.id === id ? { ...e, ...part } : e)));
  const pick = <T extends string>(label: string, value: T, all: readonly T[], name: (x: T) => string, set: (x: T) => void) => (
    <label><span>{label}</span><select aria-label={label} value={value} onChange={(e) => set(e.target.value as T)}>{all.map((x) => <option key={x} value={x}>{name(x)}</option>)}</select></label>
  );
  const when = (at: number) => new Intl.DateTimeFormat(LANGS[lang].locale, { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).format(at);
  if (!log.length) return <><p>{c.empty}</p><p className="fine">{c.priv}</p></>;
  return (
    <>
      <p className="streak" data-testid="streak">{row ? c.streak.replace("{n}", String(row)) : log[0].outcome === "used" ? c.fresh : ""}</p>
      <h3>{c.week}</h3>
      {week ? (
        <dl className="week" data-testid="week">
          <div><dt>{c.rate}</dt><dd>{c.rateV.replace("{a}", String(week.resisted)).replace("{b}", String(week.total))}</dd></div>
          {week.trigger && week.trigger !== "unknown" && <div><dt>{c.topT}</dt><dd>{c.triggers[week.trigger]}</dd></div>}
          {week.time && <div><dt>{c.topTime}</dt><dd>{c.times[week.time]}</dd></div>}
        </dl>
      ) : <p className="fine">{c.few.replace("{n}", String(ENOUGH))}</p>}
      <ul className="entries">
        {log.map((e) => (
          <li key={e.id}>
            <details>
              <summary><span><b>{outcomeName(c, e.outcome)}</b><small>{[when(e.at), e.product !== "unknown" && c.products[e.product], e.trigger !== "unknown" && c.triggers[e.trigger]].filter(Boolean).join(" · ")}</small></span></summary>
              <div className="edit">
                <label><span>{c.time}</span><input type="datetime-local" aria-label={c.time} value={local(e.at)} max={local(now)} onChange={(x) => { const at = new Date(x.target.value).getTime(); if (at > 0) edit(e.id, { at: Math.min(at, Date.now()) }); }} /></label>
                {pick(c.product, e.product, ["unknown", ...PRODUCTS] as const, (x) => (x === "unknown" ? c.unsure : c.products[x]), (product) => edit(e.id, { product }))}
                {pick(c.trigger, e.trigger, ["unknown", ...REASONS] as const, (x) => (x === "unknown" ? c.unsure : c.triggers[x]), (trigger) => edit(e.id, { trigger }))}
                {pick(c.outcome, e.outcome, OUTCOMES, (x) => outcomeName(c, x), (outcome) => edit(e.id, { outcome }))}
                <label className="tick"><input type="checkbox" aria-label={c.routine} checked={e.round} onChange={(x) => edit(e.id, { round: x.target.checked })} /><span>{c.routine}</span></label>
                <button className="secondary" onClick={() => onChange(log.filter((x) => x.id !== e.id))}><Icon name="close" />{t.remove}</button>
              </div>
            </details>
          </li>
        ))}
      </ul>
      <p className="fine">{c.priv}</p>
    </>
  );
}
