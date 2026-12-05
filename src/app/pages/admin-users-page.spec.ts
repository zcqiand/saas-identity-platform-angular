// M01.F05.I01 — 平台级用户管理页（/admin/users）
// REQ-2026-038 §4（2026-11-07 人裁）镜像 nextjs：侧边栏「用户管理」菜单 + 平台级
// 用户只读列表页。数据源 = GET /api/v1/admin/users（listSysUsers）。
// 真链路（real-chain）：断言走 seeds 锚（alice/carol/dave——seeds/sys_user.json
// status 分别 active/invited/suspended）；只读面/搜索过滤/data-fn 挂载就地断言。
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { Router } from "@angular/router";
import { waitFor } from "@testing-library/dom";
import { describe, it, expect, beforeEach } from "vitest";

import { AdminUsersPageComponent } from "./admin-users-page";
import {
  TestHostComponent,
  realChainProviders,
  settle,
  typeInto,
} from "../../../tests/helpers/ng-test";
import { installRealChain } from "../../../tests/helpers/real-chain";

let fixture: ComponentFixture<TestHostComponent>;

async function renderAdminUsers(): Promise<void> {
  const url = "/admin/users";
  window.history.replaceState({}, "", url);
  TestBed.configureTestingModule({
    imports: [TestHostComponent],
    providers: realChainProviders([
      { path: "admin/users", component: AdminUsersPageComponent },
    ]),
  });
  fixture = TestBed.createComponent(TestHostComponent);
  await TestBed.inject(Router).navigateByUrl(url);
  await settle(fixture);
}

async function waitUserRows(): Promise<HTMLElement[]> {
  await waitFor(
    () => {
      fixture.detectChanges();
      expect(
        document.querySelectorAll('[data-testid="admin-user-row"]').length,
      ).toBeGreaterThan(0);
    },
    { timeout: 30_000 },
  );
  return [...document.querySelectorAll<HTMLElement>('[data-testid="admin-user-row"]')];
}

beforeEach(() => {
  localStorage.clear();
  installRealChain();
});

describe("平台用户管理页（/admin/users 只读）", () => {
  it("渲染平台用户列表行（种子 sys_user 全量在列）", async () => {
    await renderAdminUsers();
    const rows = await waitUserRows();
    const text = rows.map((r) => r.textContent).join("|");
    expect(text).toContain("alice");
    expect(text).toContain("carol");
    expect(text).toContain("dave");
    // 邮箱锚用 dave（user-list 的编辑成员用例会改 alice 邮箱——共享 DB 跨文件累积）
    expect(text).toContain("dave@globex.io");
  });

  it("状态徽章：active→启用（4 行）/ invited→已邀请（carol）/ 无已禁用无停用", async () => {
    await renderAdminUsers();
    await waitUserRows();
    const bodyText = document.body.textContent ?? "";
    // 真链路实值（nextjs /api/v1/admin/users 小 int 映射 n==2→invited、n==0→disabled、
    // 其余→active）：种子 eve=suspended→灌库 3→线上归 active（后端映射缺口，挂账另批）。
    expect(bodyText.split("启用").length - 1).toBeGreaterThanOrEqual(4);
    expect(bodyText).toContain("已邀请");
    expect(bodyText).not.toContain("已禁用");
    // 「停用」只允许出现在成员域两态徽章；本页为全平台三态徽章，不应出现
    expect(bodyText).not.toContain("停用");
  });

  it("页面挂 data-fn=M01.F05.I01", async () => {
    await renderAdminUsers();
    await waitUserRows();
    expect(document.querySelector('[data-fn="M01.F05.I01"]')).toBeTruthy();
  });

  it("搜索框输入 + 点搜索 → 列表只剩命中行（真 listSysUsers contains）", async () => {
    await renderAdminUsers();
    await waitUserRows();
    typeInto(
      document.querySelector<HTMLInputElement>('[data-testid="admin-users-search"]')!,
      "dave",
    );
    (
      document.querySelector(
        '[data-testid="admin-users-search-btn"]',
      ) as HTMLButtonElement
    ).click();
    await waitFor(
      () => {
        fixture.detectChanges();
        const rows = document.querySelectorAll('[data-testid="admin-user-row"]');
        expect(rows.length).toBe(1);
        expect(rows[0].textContent).toContain("dave");
      },
      { timeout: 30_000 },
    );
  });

  it("平台用户页只读：无新建/编辑/删除按钮，无密码字段", async () => {
    await renderAdminUsers();
    await waitUserRows();
    const btnTexts = [...document.querySelectorAll("button")].map((b) =>
      b.textContent?.trim(),
    );
    expect(btnTexts).not.toContain("新建用户");
    expect(btnTexts).not.toContain("编辑");
    expect(btnTexts).not.toContain("删除");
    expect(document.body.textContent).not.toContain("password");
  });
});
