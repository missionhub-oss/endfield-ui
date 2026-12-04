/*
 * 亮 / 暗主题。整个页面共用一个状态，切换时写 <html data-theme>。
 *
 * 用法：
 *   const { theme, resolvedTheme, setTheme } = useTheme()
 *   setTheme("dark" | "light" | "system")
 *
 * - 选择记在 localStorage 的 `ef-theme` 里，刷新后还在。
 * - `system` 跟随操作系统，系统切换时自动更新。
 * - 浏览器支持 View Transition 且用户没开“减少动态效果”时，整页交叉淡化一次；
 *   否则直接切换。
 * - 只操作 <html>；局部反色带由使用方写 data-theme="inverse"。
 */
import { readonly, ref } from "vue";

export type Theme = "light" | "dark";
export type ThemePreference = Theme | "system";

const STORAGE_KEY = "ef-theme";
const DARK_QUERY = "(prefers-color-scheme: dark)";
const REDUCE_QUERY = "(prefers-reduced-motion: reduce)";

const theme = ref<ThemePreference>("light");
const resolvedTheme = ref<Theme>("light");
let started = false;

const isBrowser = () => typeof window !== "undefined" && !!window.document;

function isPreference(value: unknown): value is ThemePreference {
  return value === "light" || value === "dark" || value === "system";
}

function resolve(preference: ThemePreference): Theme {
  if (preference !== "system") return preference;
  return window.matchMedia?.(DARK_QUERY).matches ? "dark" : "light";
}

function readPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(STORAGE_KEY);
    if (isPreference(stored)) return stored;
  } catch {
    /* 隐私模式下 localStorage 会抛错，退回系统偏好 */
  }
  const attribute = document.documentElement.dataset.theme;
  return attribute === "dark" ? "dark" : "light";
}

function apply(preference: ThemePreference) {
  const next = resolve(preference);
  theme.value = preference;
  resolvedTheme.value = next;
  document.documentElement.dataset.theme = next;
}

/* 第一次调用 useTheme 时把系统监听、存储读取接上，只接一次。 */
function start() {
  if (started || !isBrowser()) return;
  started = true;
  apply(readPreference());

  window.matchMedia?.(DARK_QUERY).addEventListener("change", () => {
    if (theme.value === "system") apply("system");
  });
}

/** 读主题状态，并拿到切换方法。 */
export function useTheme() {
  start();

  function setTheme(preference: ThemePreference) {
    try {
      window.localStorage.setItem(STORAGE_KEY, preference);
    } catch {
      /* 存不下也能切，只是刷新后不记得 */
    }

    const change = () => apply(preference);
    const reduce = window.matchMedia?.(REDUCE_QUERY).matches;
    if (
      document.documentElement.dataset.theme === resolve(preference) ||
      typeof document.startViewTransition !== "function" ||
      reduce
    ) {
      change();
      return;
    }

    const root = document.documentElement;
    root.dataset.themeSwitching = "";
    const transition = document.startViewTransition(change);
    const done = () => {
      delete root.dataset.themeSwitching;
    };
    transition.finished.then(done, done);
    transition.ready.catch(() => {});
  }

  return {
    theme: readonly(theme),
    resolvedTheme: readonly(resolvedTheme),
    setTheme,
  };
}
