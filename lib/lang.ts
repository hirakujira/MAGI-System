import { useSyncExternalStore } from "react";

function getLang() {
  const code = navigator.language;
  return code.startsWith("zh") ? "zh" : code.startsWith("ja") ? "ja" : "en";
}

// navigator.language only exists in the browser; render English on the server so hydration matches.
export function useLang(): "zh" | "ja" | "en" {
  return useSyncExternalStore(() => () => {}, getLang, () => "en");
}
