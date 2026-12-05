// AppSwitcher — 顶部栏应用下拉（REQ-2026-038 T3 镜像 react 1bee32f）。
// 移植 react tests/integration/app-switch.test.tsx（真链路化：数据源真
// /api/v1/admin/clients——SEED.apps 种子 4 应用）。选中态落
// SelectionStoreService.selectedApp（localStorage saas.selected.app 持久化）。
import { Component } from "@angular/core";
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { Router } from "@angular/router";
import { waitFor } from "@testing-library/dom";
import { describe, it, expect, beforeEach, afterEach } from "vitest";

import { AppShell } from "./app-shell";
import {
  TestHostComponent,
  realChainProviders,
  settle,
} from "../../../tests/helpers/ng-test";
import { installRealChain, SEED } from "../../../tests/helpers/real-chain";

/** 壳层断言用的最小桩页（app-shell.spec 同款）。 */
@Component({
  selector: "app-app-switcher-stub-page",
  standalone: true,
  template: `<div data-testid="app-switcher-stub-page"></div>`,
})
class StubPage {}

let fixture: ComponentFixture<TestHostComponent>;

async function renderShell(): Promise<void> {
  window.history.replaceState({}, "", "/tenants");
  TestBed.configureTestingModule({
    imports: [TestHostComponent],
    providers: realChainProviders([
      {
        path: "",
        component: AppShell,
        children: [{ path: "tenants", component: StubPage }],
      },
    ]),
  });
  fixture = TestBed.createComponent(TestHostComponent);
  await TestBed.inject(Router).navigateByUrl("/tenants");
  await settle(fixture);
}

async function waitTrigger(): Promise<HTMLElement> {
  return await waitFor(
    () => {
      fixture.detectChanges();
      const el = document.querySelector<HTMLElement>('[data-testid="app-switcher"]');
      expect(el).toBeTruthy();
      return el!;
    },
    { timeout: 30_000 },
  );
}

async function openOptions(): Promise<HTMLElement[]> {
  const trigger = await waitTrigger();
  trigger.click();
  fixture.detectChanges();
  return await waitFor(
    () => {
      fixture.detectChanges();
      const opts = [
        ...document.querySelectorAll<HTMLElement>('[data-testid="app-option"]'),
      ];
      expect(opts.length).toBeGreaterThan(0);
      return opts;
    },
    { timeout: 30_000 },
  );
}

beforeEach(() => {
  localStorage.clear();
  installRealChain();
});

afterEach(() => {
  localStorage.clear();
});

describe("AppSwitcher 顶部栏应用下拉", () => {
  it("头部渲染应用切换器，位于租户切换器之后", async () => {
    await renderShell();
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(document.querySelector('[data-testid="tenant-switcher"]')).toBeTruthy();
        expect(document.querySelector('[data-testid="app-switcher"]')).toBeTruthy();
      },
      { timeout: 30_000 },
    );
    const tenant = document.querySelector('[data-testid="tenant-switcher"]')!;
    const app = document.querySelector('[data-testid="app-switcher"]')!;
    // 兄弟顺序：租户在前，应用在后（compareDocumentPosition）
    expect(
      tenant.compareDocumentPosition(app) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("点开列出平台应用（种子 4 个），点选后触发文案切到该应用名", async () => {
    await renderShell();
    const options = await openOptions();
    expect(options.length).toBe(SEED.apps.length);
    const firstName = options[0]!.querySelector(
      '[data-testid="app-option-name"]',
    )!.textContent!;
    options[0]!.click();
    const trigger = await waitTrigger();
    await waitFor(() => {
      fixture.detectChanges();
      expect(trigger.textContent).toContain(firstName);
    });
  });

  // 2026-11-04 人工测试反馈（第三批）：下拉项只显示名称，不显示 clientId 代码
  // （react 侧断言 textContent === name；angular mat-icon 连字文本是图标噪声，
  //  等价断言改为「含名称、不含任何 clientId 代码字面」）
  it("应用下拉项只显示名称，不显示 clientId 代码", async () => {
    await renderShell();
    const options = await openOptions();
    const codes = SEED.apps.map((a) => a.clientId);
    for (const opt of options) {
      const name = opt.querySelector('[data-testid="app-option-name"]')!.textContent!;
      expect(opt.textContent).toContain(name);
      for (const code of codes) {
        expect(opt.textContent).not.toContain(code);
      }
    }
  });

  it("点选后 selectedApp 落 localStorage（saas.selected.app）", async () => {
    await renderShell();
    const options = await openOptions();
    options[1]!.click();
    await waitFor(() => {
      const raw = localStorage.getItem("saas.selected.app");
      expect(raw).toBeTruthy();
      const sel = JSON.parse(raw!) as { id: string; name: string };
      expect(sel.id.length).toBeGreaterThan(0);
    });
  });
});
