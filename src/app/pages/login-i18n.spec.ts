// 登录页六语切换（2026-12-26 镜像波，正典 saas-nextjs login-i18n.test.tsx）。
// 切换器面不挂功能 ID（1.A⑯ 先例）。默认 zh-CN，保持既有中文文案断言与选择器不变。
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { Router } from "@angular/router";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { waitFor } from "@testing-library/dom";
import { DEFAULT_LOCALE, LOCALE_STORAGE_KEY, setLocale } from "../../i18n";
import {
  TestHostComponent,
  realChainProviders,
  settle,
} from "../../../tests/helpers/ng-test";

let fixture: ComponentFixture<TestHostComponent>;

async function renderLogin(url = "/login?client_id=saas-console"): Promise<void> {
  window.history.replaceState({}, "", url);
  TestBed.configureTestingModule({
    imports: [TestHostComponent],
    providers: realChainProviders(),
  });
  fixture = TestBed.createComponent(TestHostComponent);
  const target = new URL(url, window.location.origin);
  await TestBed.inject(Router).navigateByUrl(target.pathname + target.search);
  await settle(fixture);
}

function languageTrigger(): HTMLElement {
  const root = document.querySelector('[data-testid="language-switcher"]');
  expect(root).toBeTruthy();
  const trigger = root!.querySelector("button");
  expect(trigger).toBeTruthy();
  return trigger as HTMLElement;
}

async function openLanguageMenu(): Promise<void> {
  languageTrigger().click();
  await settle(fixture);
  await waitFor(() => expect(document.querySelector(".mat-mdc-menu-panel")).toBeTruthy());
}

async function pickLanguage(code: string): Promise<void> {
  await openLanguageMenu();
  const item = document.querySelector(
    `[data-testid="language-option-${code}"]`,
  ) as HTMLElement | null;
  expect(item).toBeTruthy();
  item!.click();
  await settle(fixture);
}

beforeEach(() => {
  setLocale(DEFAULT_LOCALE);
  localStorage.clear();
  document.cookie = "saas_locale=; max-age=0; path=/";
  document.documentElement.lang = "zh-CN";
  window.history.replaceState({}, "", "/login");
});

afterEach(() => {
  // 隔离：恢复默认语言并清空持久化，避免跨 spec 文件污染（angular isolate 关闭，
  // 同一环境串跑；残留 cookie=ja 曾让 require-auth 渲染成日语）。
  setLocale(DEFAULT_LOCALE);
  localStorage.clear();
  document.cookie = "saas_locale=; max-age=0; path=/";
  document.documentElement.lang = "zh-CN";
  vi.unstubAllEnvs();
  window.history.replaceState({}, "", "/login");
});

describe("登录页六语切换器", () => {
  it("默认 zh-CN：中文文案 + 切换器显示简体中文", async () => {
    await renderLogin();
    expect(document.body.textContent).toContain("SaaS 多租户多应用身份平台");
    expect(document.body.textContent).toContain("用户名");
    expect(document.body.textContent).toContain("密码");
    expect(languageTrigger().textContent).toContain("简体中文");
  });

  it("切到 English：标题/标签/按钮变英文，localStorage 持久化 + cookie + html lang=en", async () => {
    await renderLogin();
    await pickLanguage("en");
    await waitFor(() => {
      fixture.detectChanges();
      expect(document.body.textContent).toContain(
        "SaaS Multi-Tenant Multi-App Identity Platform",
      );
    });
    expect(document.body.textContent).toContain("Username");
    expect(document.body.textContent).toContain("Sign in");
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("en");
    expect(document.cookie).toContain("saas_locale=en");
    expect(document.documentElement.lang).toBe("en");
    expect(languageTrigger().textContent).toContain("English");
  });

  it("其余四语逐一切换都能渲染对应标题", async () => {
    await renderLogin();
    const expected: Record<string, { title: string; name: string }> = {
      "zh-TW": { title: "SaaS 多租戶多應用身分平台", name: "繁體中文" },
      ja: {
        title: "SaaS マルチテナント・マルチアプリ ID プラットフォーム",
        name: "日本語",
      },
      de: {
        title: "SaaS Identity-Plattform für mehrere Mandanten und Apps",
        name: "Deutsch",
      },
      es: {
        title: "Plataforma de identidad SaaS multiinquilino y multiaplicación",
        name: "Español",
      },
    };
    for (const [code, { title, name }] of Object.entries(expected)) {
      await pickLanguage(code);
      await waitFor(() => {
        fixture.detectChanges();
        expect(document.body.textContent).toContain(title);
      });
      expect(languageTrigger().textContent).toContain(name);
    }
  });

  it("切到 English 后后端切换器菜单标题同步翻译", async () => {
    await renderLogin();
    await pickLanguage("en");
    const badge = document.querySelector('[data-testid="backend-badge"]');
    expect(badge).toBeTruthy();
    (badge!.querySelector("button") as HTMLElement).click();
    await settle(fixture);
    await waitFor(() =>
      expect(document.querySelector(".mat-mdc-menu-panel")).toBeTruthy(),
    );
    expect(document.body.textContent).toContain("Switch backend");
  });

  it("URL 带 ?locale=ja → mount 应用日语并持久化", async () => {
    await renderLogin("/login?client_id=saas-console&locale=ja");
    await waitFor(() => {
      fixture.detectChanges();
      expect(document.body.textContent).toContain(
        "SaaS マルチテナント・マルチアプリ ID プラットフォーム",
      );
    });
    expect(localStorage.getItem(LOCALE_STORAGE_KEY)).toBe("ja");
    expect(document.documentElement.lang).toBe("ja");
  });
});
