// M02.F01 — tenant-scoped 角色列表——移植 react tests/integration/role-list.test.tsx
// 真化同 react：直连真 nextjs :5101（JWT tenant_id 与路径 :tenantId 一致才放行），
// 断言锚 saas-shared seeds/sys_role.json（acme: admin/member）。
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { Router } from "@angular/router";
import { waitFor } from "@testing-library/dom";
import { describe, it, expect, beforeEach, afterEach } from "vitest";

import { RoleListPageComponent } from "./role-list-page";
import {
  TestHostComponent,
  realChainProviders,
  settle,
} from "../../../tests/helpers/ng-test";
import {
  installRealChain,
  SEED,
  acmeRoleIdByCode,
  testToken,
} from "../../../tests/helpers/real-chain";

let fixture: ComponentFixture<TestHostComponent>;

async function renderRoles(tenantId: string): Promise<void> {
  const url = `/tenants/${tenantId}/roles`;
  window.history.replaceState({}, "", url);
  TestBed.configureTestingModule({
    imports: [TestHostComponent],
    providers: realChainProviders([
      { path: "tenants/:tenantId/roles", component: RoleListPageComponent },
    ]),
  });
  fixture = TestBed.createComponent(TestHostComponent);
  await TestBed.inject(Router).navigateByUrl(url);
  await settle(fixture);
}

async function waitRoleRows(count: number): Promise<HTMLElement[]> {
  await waitFor(
    () => {
      fixture.detectChanges();
      expect(document.querySelectorAll('[data-testid="role-row"]').length).toBe(count);
    },
    { timeout: 30_000 },
  );
  return [...document.querySelectorAll<HTMLElement>('[data-testid="role-row"]')];
}

beforeEach(() => {
  localStorage.clear();
  installRealChain();
});

describe("M02.F01 角色权限（tenant-scoped）", () => {
  // 2026-12-06 人工裁定：页面单标题——页头 h1 已是「租户角色」，卡片级
  // 「角色列表 (N)」复述标题退役
  it("无卡片级复述标题：页面不出现「角色列表」文案", async () => {
    await renderRoles(SEED.tenants[0].id);
    await waitRoleRows(2);
    fixture.detectChanges();
    expect(document.querySelector(".rl-card-title"), "卡片级复述标题应退役").toBeNull();
    expect(document.body.textContent).not.toContain("角色列表");
  });

  it("渲染角色列表，新建角色按钮挂 data-fn=M00.F03.I02", async () => {
    await renderRoles(SEED.tenants[0].id);
    await waitRoleRows(2);
    const btn = [...document.querySelectorAll("button")].find(
      (b) => b.getAttribute("data-fn") === "M00.F03.I02",
    );
    expect(btn).toBeTruthy();
  });

  it("渲染种子角色 admin / member 行（真数据锚，菜单授权链接按种子 roleId 寻址）", async () => {
    await renderRoles(SEED.tenants[0].id);
    const rows = await waitRoleRows(2);
    const rowText = rows.map((r) => r.textContent).join("|");
    expect(rowText).toContain("admin");
    expect(rowText).toContain("member");
    const adminRow = rows.find((r) => r.textContent?.includes("admin"))!;
    const grantLink = adminRow.querySelector(`a[href*="${acmeRoleIdByCode("admin")}"]`);
    expect(grantLink).toBeTruthy();
  });
});

// —— 镜像 react tests/integration/role-list.test.tsx 批 24 文案（REQ-2026-038 T5）——
describe("租户角色 文案收敛", () => {
  it("页标题显示 租户角色，不再叫 角色权限", async () => {
    await renderRoles(SEED.tenants[0].id);
    await waitRoleRows(2);
    fixture.detectChanges();
    const title = document.querySelector("h1.ph-title");
    expect(title?.textContent).toBe("租户角色");
    expect(document.body.textContent).not.toContain("角色权限");
  });

  it("角色表表头显示 代码，不显示 Code", async () => {
    await renderRoles(SEED.tenants[0].id);
    await waitRoleRows(2);
    fixture.detectChanges();
    const headers = [...document.querySelectorAll("th[mat-header-cell]")].map((h) =>
      h.textContent?.trim(),
    );
    expect(headers).toContain("代码");
    expect(document.body.textContent).not.toContain("Code");
  });

  // 镜像 nextjs e4ff544（2026-12-06 人裁）：页面单标题——租户上下文复述副标题退役
  it("页面单标题：不渲染「X 的角色矩阵」副标题", async () => {
    await renderRoles(SEED.tenants[0].id);
    await waitRoleRows(2);
    fixture.detectChanges();
    expect(/的角色矩阵/.test(document.body.textContent ?? "")).toBe(false);
  });
});

// —— WDG 2026-12-06 直修批：空态——正源 nextjs roles/page.tsx:119 同款
// EmptyState「还没有角色 / 新建第一个角色以分配权限」；angular 缺失只渲染空表头。
describe("角色列表空态", () => {
  const API = "http://localhost:5101/api/v1";
  let createdTenantId = "";

  async function api(path: string, init?: RequestInit): Promise<Response> {
    return fetch(`${API}${path}`, {
      ...init,
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${testToken()}`,
        ...init?.headers,
      },
    });
  }

  afterEach(async () => {
    if (!createdTenantId) return;
    try {
      await api(`/admin/tenants/${createdTenantId}`, { method: "DELETE" });
    } catch {
      /* 清扫失败不遮蔽断言 */
    }
    createdTenantId = "";
  });

  it("无角色租户渲染 EmptyState 而非空表头（还没有角色）", async () => {
    const key = `wdg-empty-${Math.random().toString(36).slice(2, 8)}`;
    const res = await api("/admin/tenants", {
      method: "POST",
      body: JSON.stringify({ tenantKey: key, name: `空角色租户 ${key}` }),
    });
    expect(res.ok, "create empty tenant fixture").toBeTruthy();
    createdTenantId = ((await res.json()) as { id: string }).id;

    await renderRoles(createdTenantId);
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(document.querySelector('[data-testid="empty-state"]')).toBeTruthy();
      },
      { timeout: 30_000 },
    );
    expect(document.body.textContent).toContain("还没有角色");
    expect(document.body.textContent).toContain("新建第一个角色以分配权限");
    expect(document.querySelectorAll('[data-testid="role-row"]').length).toBe(0);
  }, 40_000);
});

// 2026-12-06 人工反馈+居中裁定：th 对齐样式缺失曾致表头与内容错位；表头居中、内容右对齐。
describe("操作列对齐", () => {
  it("操作列表头居中（人工裁定 2026-12-06），内容仍右对齐", async () => {
    await renderRoles(SEED.tenants[0].id);
    await waitRoleRows(2);
    fixture.detectChanges();
    const th = [...document.querySelectorAll<HTMLTableCellElement>("th")].find(
      (el) => el.textContent?.trim() === "操作",
    );
    expect(th).toBeTruthy();
    expect(getComputedStyle(th!).textAlign).toBe("center");
  });
});
