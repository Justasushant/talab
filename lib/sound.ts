// How a text sounds, in plain Latin letters. "ज़र्दा ले आओ", "zarda le aao" and "jarda ले aao" all come out as
// "jarda le ao", so one rule covers every script and spelling. Not for display.

const CONSONANTS: Record<number, string> = {
  0x15: "k", 0x16: "kh", 0x17: "g", 0x18: "gh", 0x19: "n", 0x1a: "ch", 0x1b: "chh", 0x1c: "j", 0x1d: "jh", 0x1e: "n",
  0x1f: "t", 0x20: "th", 0x21: "d", 0x22: "dh", 0x23: "n", 0x24: "t", 0x25: "th", 0x26: "d", 0x27: "dh", 0x28: "n", 0x29: "n",
  0x2a: "p", 0x2b: "f", 0x2c: "b", 0x2d: "bh", 0x2e: "m", 0x2f: "y", 0x30: "r", 0x31: "r", 0x32: "l", 0x33: "l", 0x34: "l", 0x35: "v",
  0x36: "sh", 0x37: "sh", 0x38: "s", 0x39: "h", 0x5f: "y", 0x71: "v",
};
const VOWELS = ["a", "a", "i", "i", "u", "u", "ri", "l", "e", "e", "e", "ai", "o", "o", "o", "au"]; // from 0x05
const SIGNS: Record<number, string> = {
  0x3e: "a", 0x3f: "i", 0x40: "i", 0x41: "u", 0x42: "u", 0x43: "ri", 0x44: "ri", 0x45: "e", 0x46: "e", 0x47: "e", 0x48: "ai", 0x49: "o", 0x4a: "o", 0x4b: "o", 0x4c: "au",
};
const CHILLU: Record<string, string> = { "ൺ": "n", "ൻ": "n", "ർ": "r", "ൽ": "l", "ൾ": "l", "ൿ": "k", "ৎ": "t" };

/** The Indian scripts share one order of letters, so one table reads all of them. */
function latin(word: string): string {
  let out = "";
  let open = false; // the last consonant still carries its own "a"
  const close = () => {
    if (open) out += "a";
    open = false;
  };
  for (const c of word) {
    const code = c.codePointAt(0)!;
    if (CHILLU[c]) {
      close();
      out += CHILLU[c];
      continue;
    }
    if (code < 0x900 || code > 0xd7f) {
      close();
      out += c;
      continue;
    }
    if (code === 0xa71) continue; // Punjabi addak: it only doubles the next sound
    const at = code & 0x7f;
    if (CONSONANTS[at]) {
      close();
      out += CONSONANTS[at];
      open = true;
    } else if (SIGNS[at]) {
      out += SIGNS[at];
      open = false;
    } else if (at === 0x4d) open = false;
    else if (at === 0x01 || at === 0x02 || at === 0x70) {
      close();
      out += "n";
    } else if (at >= 0x05 && at <= 0x14) {
      close();
      out += VOWELS[at - 5];
    } else if (at === 0x72) {
      close();
      out += "e";
    }
  }
  // The last "a" is written but not spoken, unless it is the only vowel.
  if (open && !/[aeiou]/.test(out)) out += "a";
  return out;
}

/** Words of the text by sound, with a space on both sides. */
export function sound(text: string): string {
  const plain = text.normalize("NFKC").normalize("NFD").replace(/[\u0300-\u036f\u093c\u09bc\u0a3c\u0b3c\u00ad\u200b-\u200f\u2060\ufeff]/g, "").normalize("NFC").toLowerCase()
    // NFC does not join these again
    .replace(/[\u0958-\u095e]/g, (c) => "कखगजडढफ"[c.charCodeAt(0) - 0x958]);
  const words = plain.replace(/['’]/g, "").split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean).map((word) =>
    latin(word)
      .replace(/z/g, "j").replace(/w/g, "v").replace(/q/g, "k").replace(/ph/g, "f").replace(/ck/g, "k")
      .replace(/ee/g, "i").replace(/oo/g, "u").replace(/n(?=[pb])/g, "m").replace(/([a-z])\1+/g, "$1")
      .replace(/^(nahin|nhi|nhin|nai|nahe)$/, "nahi")
      .replace(/^(men|mein|mei)$/, "me").replace(/^(munh|mooh)$/, "muh").replace(/ie(?=ga?$|$)/, "iye"));
  // "l e a a o" is "le ao"
  return ` ${words.join(" ")} `.replace(/(?<= )(?:[a-z] ){2,}/g, (run) => `${run.replace(/ /g, "").replace(/([a-z])\1+/g, "$1")} `);
}
