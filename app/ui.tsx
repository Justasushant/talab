"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { LINES } from "@/lib/help.ts";
import { CARE } from "@/lib/strings/care.ts";
import type { Lang } from "@/lib/lang.ts";
import type { Strings } from "@/lib/strings/index.ts";
import type { quitlineStatus } from "@/lib/quitline.ts";

const ICONS = {
  mic: <><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3" /></>,
  stop: <rect x="7" y="7" width="10" height="10" rx="2.5" fill="currentColor" />,
  sound: <path d="M4.5 9.500v5h3.500l4.500 4v-13l-4.500 4zM16 9a4.200 4.200 0 0 1 0 6M18.500 6.500a7.800 7.800 0 0 1 0 11" strokeLinejoin="round" />,
  muted: <path d="M4.5 9.500v5h3.500l4.500 4v-13l-4.500 4zM16.500 9.500l4.500 5M21 9.500l-4.500 5" strokeLinejoin="round" />,
  micOff: <path d="M9 9.500V11a3 3 0 0 0 4.800 2.400M15 11V6a3 3 0 0 0-5.600-1.500M5.500 11.500a6.500 6.500 0 0 0 10.500 5.100M18.500 11.500a6.500 6.500 0 0 1-.6 2.700M12 18v3M4.500 4l15 16" strokeLinejoin="round" />,
  keyboard: <><rect x="3" y="6" width="18" height="12" rx="2.5" /><path d="M7 10h.01M11 10h.01M15 10h.01M8.500 14h7" strokeWidth="2" /></>,
  replay: <path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4v4h4" strokeLinejoin="round" />,
  close: <path d="M6.5 6.500l11 11M17.5 6.500l-11 11" />,
  up: <path d="M12 19V5.500M6 11.500l6-6 6 6" strokeLinejoin="round" strokeWidth="2" />,
  menu: <path d="M4.5 8h15M4.5 16h15" strokeWidth="2" />,
  chat: <path d="M5 6.500h14v9.500h-7.500l-4 3.500v-3.500H5z" strokeLinejoin="round" />,
  timer: <><circle cx="12" cy="13.5" r="7" /><path d="M12 13.500V9.500M9.500 3.500h5" /></>,
  log: <path d="M5.500 19.500v-6M12 19.500v-15M18.500 19.500v-10" strokeWidth="2" />,
  phone: <path d="M6.5 4h3l1.5 4-2 1.500a11 11 0 0 0 5.5 5.500l1.5-2 4 1.500v3a2 2 0 0 1-2 2A15.5 15.5 0 0 1 4.5 6a2 2 0 0 1 2-2z" strokeLinejoin="round" />,
};
export const Icon = ({ name }: { name: keyof typeof ICONS }) => (
  <svg className="i" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">{ICONS[name]}</svg>
);

/** Native dialog: traps focus, closes on Escape, returns focus afterwards. */
export function Dialog({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} aria-label={title} onClick={(e) => e.target === ref.current && ref.current.close()}>
      {open && <div className="sheet"><h2>{title}</h2>{children}</div>}
    </dialog>
  );
}

/** A setting that is on or off, with one line that says what it does. */
export function Switch({ label, hint, on, onChange }: { label: string; hint?: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button className="switch" role="switch" aria-checked={on} onClick={() => onChange(!on)}>
      <span><b>{label}</b>{hint && <small>{hint}</small>}</span><i />
    </button>
  );
}

export function CallLink({ t, line, className }: { t: Strings; line: keyof typeof LINES; className?: string }) {
  const call = t.call.replace("{n}", LINES[line].number);
  return <a className={className} href={`tel:${LINES[line].tel}`} aria-label={call}><Icon name="phone" />{className ? call : LINES[line].number}</a>;
}

/** Every help line, one tap from any screen. */
export function HelpLines({ t, lang, quitline }: { t: Strings; lang: Lang; quitline: ReturnType<typeof quitlineStatus> | null }) {
  const row = (line: keyof typeof LINES, text: string, more?: ReactNode) => (
    <li className={line}>
      <a href={`tel:${LINES[line].tel}`}><Icon name="phone" /><span>{LINES[line].number}</span></a>
      <div><p>{text}</p>{more}</div>
    </li>
  );
  return (
    <ul className="lines">
      {row("emergency", t.emergency)}
      {row("counsel", t.counsel)}
      {row("emotional", t.emotional)}
      {row("women", t.women)}
      {row("child", t.child)}
      {row("quitline", t.quitline, <>
        {quitline && <p className={quitline.open ? "open" : "closed"} data-testid="quitline">{quitline.label}</p>}
        <p>{t.hours}</p>
      </>)}
      {row("mcessation", CARE[lang].sms)}
    </ul>
  );
}
