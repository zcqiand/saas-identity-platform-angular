// UserMenu — 顶部栏用户菜单（REQ-2026-038 T3 镜像 react 1bee32f）。
// 移植 react tests/integration/user-menu.test.tsx（真链路化：会话态直写 localStorage
// 契约 key，AppShell 挂真 whoami/TenantSwitcher 走 :5101）。
// 用户名源 = 登录会话（TenantStoreService user.username，登录响应权威携带）。
// 与 react 差异：Radix 要 PointerEvent shim；angular mat-menu 在 jsdom 下 click
// 触发即开（tenant-switcher.spec 同款，noop 动画）。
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
import { installRealChain } from "../../../tests/helpers/real-chain";

/** 壳层断言用的最小桩页（app-shell.spec 同款）。 */
@Component({
  selector: "app-user-menu-stub-page",
  standalone: true,
  template: `<div data-testid="user-menu-stub-page"></div>`,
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

function waitTrigger(): Promise<HTMLElement> {
  return waitFor(() => {
    fixture.detectChanges();
    const el = document.querySelector<HTMLElement>('[data-testid="user-menu-trigger"]');
    expect(el).toBeTruthy();
    return el!;
  });
}

beforeEach(() => {
  localStorage.clear();
  installRealChain();
});

afterEach(() => {
  localStorage.clear();
});

describe("UserMenu 顶部栏用户菜单", () => {
  it("头部渲染用户菜单触发器（图标+会话用户名），不再有独立登出按钮", async () => {
    await renderShell();
    const trigger = await waitTrigger();
    expect(trigger.textContent).toContain("alice");
    expect(trigger.textContent).not.toContain("未登录");
    expect(document.querySelector('[data-testid="logout-btn"]')).toBeNull();
  });

  // mat-menu：jsdom 下 click 触发即开（noop 动画），内容挂 overlay 容器
  it("点开下拉含登出项（登出功能收进菜单，data-fn=M01.F04.I06 随迁）", async () => {
    await renderShell();
    const trigger = await waitTrigger();
    trigger.click();
    fixture.detectChanges();
    const logout = await waitFor(() => {
      fixture.detectChanges();
      const el = document.querySelector<HTMLElement>('[data-testid="user-menu-logout"]');
      expect(el).toBeTruthy();
      return el!;
    });
    expect(logout.getAttribute("data-fn")).toBe("M01.F04.I06");
    expect(logout.textContent).toContain("登出");
  });

  // 样式面：触发器 chip 化——与租户 chip 同款 stroked outline（2026-11-18 用户截图
  // 裁定的 angular 等价面 = mat-stroked-button，类名 mat-mdc-outlined-button）。
  it("用户菜单触发器 chip 化：stroked outline（背景+边框），不再裸 ghost 文本", async () => {
    await renderShell();
    const trigger = await waitTrigger();
    expect(trigger.classList.contains("mat-mdc-outlined-button")).toBe(true);
  });
});
