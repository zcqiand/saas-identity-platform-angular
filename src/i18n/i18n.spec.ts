// 六语 i18n 内核单测（2026-12-26 镜像波，正典 saas-nextjs tests/unit/i18n.test.ts）。
// 切换器/语言设施面不挂功能 ID（1.A⑯ 先例）。
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  DEFAULT_LOCALE,
  LANGUAGE_NAMES,
  LOCALE_STORAGE_KEY,
  LOCALES,
  MESSAGES,
  getLocale,
  initLocale,
  isLocale,
  setLocale,
  subscribeLocale,
  t,
} from "./index";

const placeholders = (text: string): string[] =>
  [...text.matchAll(/\{(\w+)\}/g)].map((m) => m[1] as string).sort();

describe("i18n 六语内核", () => {
  beforeEach(() => {
    setLocale(DEFAULT_LOCALE);
    localStorage.clear();
    document.cookie = "saas_locale=; max-age=0; path=/";
    document.documentElement.lang = "zh-CN";
  });

  afterEach(() => {
    // 隔离：此文件最后一条会留下 cookie=xx / currentLocale 非默认；同一环境串跑
    // 后续 spec 不能继承。
    setLocale(DEFAULT_LOCALE);
    localStorage.clear();
    document.cookie = "saas_locale=; max-age=0; path=/";
    document.documentElement.lang = "zh-CN";
  });

  it("六语顺序与母语名称固定", () => {
    expect([...LOCALES]).toEqual(["zh-CN", "zh-TW", "en", "ja", "de", "es"]);
    expect(DEFAULT_LOCALE).toBe("zh-CN");
    expect(LANGUAGE_NAMES["zh-CN"]).toBe("简体中文");
    expect(LANGUAGE_NAMES["zh-TW"]).toBe("繁體中文");
    expect(LANGUAGE_NAMES.en).toBe("English");
    expect(LANGUAGE_NAMES.ja).toBe("日本語");
    expect(LANGUAGE_NAMES.de).toBe("Deutsch");
    expect(LANGUAGE_NAMES.es).toBe("Español");
  });

  it("五语目录键集合与 zh-CN 完全对齐", () => {
    const base = Object.keys(MESSAGES["zh-CN"]).sort();
    for (const locale of LOCALES) {
      expect(Object.keys(MESSAGES[locale]).sort()).toEqual(base);
    }
  });

  it("占位符集合逐键与 zh-CN 对齐", () => {
    const base = MESSAGES["zh-CN"];
    for (const locale of LOCALES) {
      for (const key of Object.keys(base) as (keyof typeof base)[]) {
        expect(placeholders(MESSAGES[locale][key]), `${locale}:${String(key)}`).toEqual(
          placeholders(base[key]),
        );
      }
    }
  });

  it("t 替换占位符 + 非法/缺失键回落", () => {
    expect(
      t("login.error.backendUnreachable", { target: "rails", message: "timeout" }),
    ).toBe("后端不可达（rails）：timeout");
    setLocale("en");
    expect(t("login.error.backendUnreachable", { target: "go", message: "EOF" })).toBe(
      "Backend unreachable (go): EOF",
    );
    expect(isLocale("fr")).toBe(false);
    expect(isLocale("en")).toBe(true);
  });

  it("setLocale 持久化 localStorage + cookie + html lang", () => {
    setLocale("ja");
    expect(getLocale()).toBe("ja");
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("ja");
    expect(document.cookie).toContain("saas_locale=ja");
    expect(document.documentElement.lang).toBe("ja");
  });

  it("subscribeLocale 在语言变更时通知，取消订阅后不再通知", () => {
    const seen: string[] = [];
    const unsubscribe = subscribeLocale(() => seen.push(getLocale()));
    setLocale("de");
    expect(seen).toEqual(["de"]);
    unsubscribe();
    setLocale("es");
    expect(seen).toEqual(["de"]);
  });

  it("initLocale：localStorage 合法值优先，非法时回退 cookie，非法 cookie 忽略", () => {
    localStorage.setItem(LOCALE_STORAGE_KEY, "de");
    initLocale();
    expect(getLocale()).toBe("de");

    localStorage.removeItem(LOCALE_STORAGE_KEY);
    document.cookie = "saas_locale=es; path=/";
    initLocale();
    expect(getLocale()).toBe("es");

    localStorage.clear();
    document.cookie = "saas_locale=xx; path=/";
    initLocale();
    expect(getLocale()).toBe("es");
  });
});
