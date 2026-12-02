/**
 * 外觀設定：深淺色模式與主題色。存在 localStorage，不可用時只在本次生效。
 */
export type ThemeMode = "system" | "light" | "dark";
export type Accent = "teal" | "lavender" | "amber" | "coral";

const KEY = "MJICraftworksTheme";

export const AccentOptions: { id: Accent; name: string; swatch: string }[] = [
  { id: "teal", name: "島嶼青", swatch: "#14998a" },
  { id: "lavender", name: "薰衣草", swatch: "#8b6fd6" },
  { id: "amber", name: "琥珀", swatch: "#d08a16" },
  { id: "coral", name: "珊瑚", swatch: "#e06455" },
];

export const ModeOptions: { id: ThemeMode; name: string }[] = [
  { id: "system", name: "跟隨系統" },
  { id: "light", name: "淺色" },
  { id: "dark", name: "深色" },
];

export class ThemeState {
  mode: ThemeMode = "system";
  accent: Accent = "teal";
  /** 系統目前是否為深色（僅用於顯示） */
  systemDark = false;

  constructor() {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || "{}");
      if (s.mode) this.mode = s.mode;
      if (s.accent) this.accent = s.accent;
    } catch (e) { /* ignore */ }
    if (typeof window !== "undefined" && window.matchMedia) {
      const mq = window.matchMedia("(prefers-color-scheme: dark)");
      this.systemDark = mq.matches;
      mq.addEventListener?.("change", (e) => { this.systemDark = e.matches; this.apply(); });
    }
    this.apply();
  }

  get isDark() {
    return this.mode === "dark" || (this.mode === "system" && this.systemDark);
  }

  setMode(m: ThemeMode) { this.mode = m; this.save(); this.apply(); }
  setAccent(a: Accent) { this.accent = a; this.save(); this.apply(); }

  /** 依序切換 系統 → 淺色 → 深色 */
  cycleMode() {
    const order: ThemeMode[] = ["system", "light", "dark"];
    this.setMode(order[(order.indexOf(this.mode) + 1) % order.length]);
  }

  apply() {
    if (typeof document === "undefined") return;
    const root = document.documentElement;
    root.dataset.mjiTheme = this.isDark ? "dark" : "light";
    root.dataset.mjiAccent = this.accent;
    root.style.colorScheme = this.isDark ? "dark" : "light";
  }

  save() {
    try { localStorage.setItem(KEY, JSON.stringify({ mode: this.mode, accent: this.accent })); } catch (e) { /* ignore */ }
  }
}

/** 全站共用的外觀狀態 */
export const themeState = new ThemeState();
