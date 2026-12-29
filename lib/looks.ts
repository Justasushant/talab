export const LOOKS = ["dots", "grain", "glass", "soft", "bubble", "ascii"] as const;
export type Look = (typeof LOOKS)[number];
export const LOOK_NAMES: Record<Look, string> = { dots: "Dots", grain: "Grain", glass: "Glass", soft: "Soft", bubble: "Bubble", ascii: "ASCII" };
export const isLook = (x: unknown): x is Look => LOOKS.includes(x as Look);
