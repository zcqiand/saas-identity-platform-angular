// i18n 轻量内核（零依赖）：语言状态 + localStorage/cookie 持久化 + t()。
//
// 2026-12-26 多语言镜像波：默认 zh-CN；登录页切换六语后持久化，SSO 回跳以
// ?locale=<code> 随行（见 src/lib/sso-return-url.ts）。
// Angular 集成：当前语言用 signal 承载，模板里调 t() 会读到该 signal，
// OnPush 组件随语言切换自动标脏重渲染。
import { signal } from "@angular/core";
import { DEFAULT_LOCALE, LOCALES, MESSAGES, type Locale } from "./messages";

export {
  DEFAULT_LOCALE,
  LANGUAGE_NAMES,
  LOCALES,
  MESSAGES,
  type Locale,
  type MessageKey,
} from "./messages";

export const LOCALE_STORAGE_KEY = "saas.locale";
const LOCALE_COOKIE = "saas_locale";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

const currentLocale = signal<Locale>(DEFAULT_LOCALE);
const listeners = new Set<() => void>();

function notify(): void {
  for (const listener of listeners) listener();
}

export function subscribeLocale(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && (LOCALES as readonly string[]).includes(value);
}

export function getLocale(): Locale {
  return currentLocale();
}

/** 只读 signal：给模板/组件按 signal 依赖追踪（t() 内部也会读同一信号）。 */
export function localeSignal() {
  return currentLocale.asReadonly();
}

function applyDocumentLang(locale: Locale): void {
  if (typeof document !== "undefined") {
    document.documentElement.lang = locale;
  }
}

/** 客户端生效：写 localStorage + cookie + <html lang>。 */
export function setLocale(next: Locale): void {
  if (!isLocale(next)) return;
  currentLocale.set(next);
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // 隐私模式等 storage 不可用：仅内存生效
    }
    if (typeof document !== "undefined") {
      document.cookie = `${LOCALE_COOKIE}=${next}; path=/; max-age=${COOKIE_MAX_AGE}; SameSite=Lax`;
    }
    applyDocumentLang(next);
  }
  notify();
}

function readCookieLocale(): string | null {
  if (typeof document === "undefined") return null;
  const prefix = `${LOCALE_COOKIE}=`;
  for (const part of document.cookie.split(";")) {
    const item = part.trim();
    if (item.startsWith(prefix)) return item.slice(prefix.length);
  }
  return null;
}

/** 客户端挂载时调用：从 localStorage 恢复合法语言；缺省/非法时回退 cookie（仍无效保持当前/default）。 */
export function initLocale(): void {
  if (typeof window === "undefined") return;
  let stored: string | null;
  try {
    stored = window.localStorage.getItem(LOCALE_STORAGE_KEY);
  } catch {
    stored = null;
  }
  const candidate = isLocale(stored) ? stored : readCookieLocale();
  const previous = currentLocale();
  if (isLocale(candidate)) currentLocale.set(candidate);
  applyDocumentLang(currentLocale());
  if (currentLocale() !== previous) notify();
}

/** 模板占位符替换：{name} ← params.name；未提供的占位符原样保留。 */
export function formatMessage(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, key: string) =>
    Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match,
  );
}

/** 取当前语言文案；当前语言缺失键回退 zh-CN；两边都缺返回键名本身。 */
export function t(key: string, params?: Record<string, string | number>): string {
  const table = MESSAGES[currentLocale()];
  const fallback = MESSAGES[DEFAULT_LOCALE];
  const template =
    (table as Record<string, string>)[key] ??
    (fallback as Record<string, string>)[key] ??
    key;
  return formatMessage(template, params);
}
