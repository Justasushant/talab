// National Tobacco Quitline: Tuesday–Sunday, 8 AM–8 PM IST. Closed Mondays.
import { LANGS, type Lang } from "./lang.ts";
import { STRINGS } from "./strings/index.ts";

// Some browsers have no Odia day names and would show English ones.
const ODIA_DAYS = ["ରବିବାର", "ସୋମବାର", "ମଙ୍ଗଳବାର", "ବୁଧବାର", "ଗୁରୁବାର", "ଶୁକ୍ରବାର", "ଶନିବାର"];
const IST_MS = 5.5 * 3600_000; // India has no daylight saving

export function quitlineStatus(now: Date, lang: Lang): { open: boolean; label: string } {
  const t = STRINGS[lang];
  const ist = new Date(now.getTime() + IST_MS);
  const day = ist.getUTCDay();
  const hour = ist.getUTCHours();
  if (day !== 1 && hour >= 8 && hour < 20) return { open: true, label: t.open };
  let next = hour < 8 ? day : (day + 1) % 7;
  if (next === 1) next = 2;
  // 4 January 1970 was a Sunday.
  const name = lang === "od" ? ODIA_DAYS[next] : new Intl.DateTimeFormat(LANGS[lang].locale, { weekday: "long", timeZone: "UTC" }).format((3 + next) * 86_400_000);
  return { open: false, label: t.closed.replace("{day}", next === day ? t.todayWord : name) };
}
