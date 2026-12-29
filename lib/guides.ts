// Official pages for app time limits. Shown without any search, so they also work when Gemini is off.
export const DEVICES = ["Android", "iPhone"] as const;
export type Device = (typeof DEVICES)[number];
export const MANUALS: Record<Device, string> = {
  Android: "https://support.google.com/android/answer/9346420",
  iPhone: "https://support.apple.com/guide/iphone/set-schedules-and-time-allowances-iphb0c7313c9/ios",
};
