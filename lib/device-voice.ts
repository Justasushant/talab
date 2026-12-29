// The phone's own voices. They cost nothing and can work offline, but not every phone has one for every
// language. Only Talab's fixed texts are read this way, and only by voices that stay on the device.
import { LANGS, type Lang } from "./lang.ts";

const synth = () => (typeof speechSynthesis === "undefined" ? null : speechSynthesis);

export function deviceVoice(lang: Lang): SpeechSynthesisVoice | null {
  const want = (lang === "hinglish" ? "hi-IN" : LANGS[lang].locale).toLowerCase();
  const local = (synth()?.getVoices() ?? []).filter((v) => v.localService);
  const tag = (v: SpeechSynthesisVoice) => v.lang.toLowerCase().replace("_", "-");
  return local.find((v) => tag(v) === want) ?? local.find((v) => tag(v).split("-")[0] === want.split("-")[0]) ?? null;
}

/** Resolves when the voice stops, for whatever reason. `onStart` fires only if it really begins to speak. */
export function speakOnDevice(voice: SpeechSynthesisVoice, text: string, onStart: () => void): Promise<void> {
  return new Promise((done) => {
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.95;
    u.onstart = onStart;
    u.onend = u.onerror = () => done();
    synth()!.cancel();
    synth()!.resume();
    synth()!.speak(u);
  });
}

export const stopDeviceVoice = () => synth()?.cancel();

/** Some phones only allow speech that first began inside a tap. */
export function wakeDeviceVoice() {
  const u = synth() && new SpeechSynthesisUtterance("");
  if (u) synth()!.speak(u);
}
