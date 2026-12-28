// M00.F04 — 角色菜单授权页（REQ-2026-038 T5 批 14/19/20/15 镜像重写）。
// 移植 react tests/integration/role-menu-grant.test.tsx：页头描述 = 角色 角色名（代码）；
// 页内应用下拉移除、授权摘要卡片删除；数据源 = 头部应用切换器选中项（单应用菜单树）；
// 树形渲染（depth 断言）；save() 唯一 toast。
// 隔离纪律同前：beforeEach 真 API 造 TEST- 前缀临时角色，把 acme admin 种子授权集
// 灌进临时角色（只写 TEST- 行），afterEach 按前缀 DELETE 清扫。
// angular 适配（与 react 断言的偏差）：
//   1. SelectionStoreService 是 root 单例、构造时一次 hydrate——react 每渲染新
//      Provider，angular 用 beforeEach 显式 setSelectedApp 归位 lab-management，
//      切应用用例直接调 setSelectedApp（setter 同步落 localStorage，语义同 react 预置）。
//   2. 保存按钮文案 textContent?.trim() 比对（prettier 模板空白指纹，沿用旧注）。
//   3. toast 计数用 TestBed.inject(ToastService) 上 vi.spyOn（sonner mock 同构）。
//   4. it() 标题不带功能 ID 字面（fnReporter 泄漏禁令）；锚由页面 data-fn 承载。
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { Router } from "@angular/router";
import { waitFor } from "@testing-library/dom";
import { QueryClient } from "@tanstack/angular-query";
import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

import { RoleMenuGrantPageComponent } from "./role-menu-grant-page";
import { ToastService } from "../ui/toast.service";
import { SelectionStoreService } from "../../state/selection-store.service";
import {
  TestHostComponent,
  realChainProviders,
  settle,
} from "../../../tests/helpers/ng-test";
import {
  installRealChain,
  SEED,
  testToken,
  acmeAdminGrantCount,
  acmeRoleIdByCode,
  menusByAppCode,
} from "../../../tests/helpers/real-chain";

const TENANT_ID = SEED.tenants[0].id;
const APP_CODE = "lab-management";
const ROLES_PATH = `/api/v1/tenants/${TENANT_ID}/roles`;
const ROLE_CODE_PREFIX = "TEST-";
const API = "http://localhost:5101";

let fixture: ComponentFixture<TestHostComponent>;
/** beforeEach 造的临时角色 id，本文件用例串行消费。 */
let testRoleId = "";
let testRoleCode = "";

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

function seedGrant(): string[] {
  const adminRoleId = acmeRoleIdByCode("admin");
  const grant = SEED.roleMenus.find((g) => g.roleId === adminRoleId);
  if (!grant) throw new Error("seeds 缺 acme admin 的 sys_role_menu 行——种子契约漂移");
  return [...grant.menuIds];
}

/** 真 API 造 TEST- 前缀临时角色（roleCode 带随机尾，避开唯一键与残留行）。 */
async function createTestRole(): Promise<{ id: string; code: string }> {
  const code = `${ROLE_CODE_PREFIX}${Math.random().toString(36).slice(2, 10)}`;
  const res = await api(ROLES_PATH, {
    method: "POST",
    body: JSON.stringify({
      clientId: APP_CODE,
      roleCode: code,
      roleName: "授权页临时角色",
    }),
  });
  expect(res.ok, `create TEST- role via ${ROLES_PATH}`).toBeTruthy();
  const body = (await res.json()) as { id: string };
  return { id: body.id, code };
}

/** 按前缀清扫本租户全部 TEST- 角色（幂等；连上次失败遗留的一并清）。 */
async function purgeTestRoles(): Promise<void> {
  try {
    const res = await api(`${ROLES_PATH}?page=0&pageSize=100`);
    if (!res.ok) return;
    const body = (await res.json()) as { items: Array<{ id: string; roleCode: string }> };
    for (const role of body.items) {
      if (role.roleCode.startsWith(ROLE_CODE_PREFIX)) {
        await api(`${ROLES_PATH}/${role.id}`, { method: "DELETE" });
      }
    }
  } catch {
    /* 清扫失败不遮蔽断言：TEST- 行只污染 scratch 库，下轮重灌自愈 */
  }
}

async function putGrant(roleId: string, menuIds: string[]): Promise<void> {
  const res = await api(`/api/v1/tenants/${TENANT_ID}/roles/${roleId}/menus?clientId=`, {
    method: "PUT",
    body: JSON.stringify({ menuIds }),
  });
  expect(res.ok, `grant seed set to TEST- role ${roleId}`).toBeTruthy();
}

async function renderGrant(): Promise<void> {
  expect(testRoleId, "fail-fast: TEST- 角色 id 缺失——beforeEach 造角失败？").toBeTruthy();
  const url = `/tenants/${TENANT_ID}/roles/${testRoleId}/menus`;
  window.history.replaceState({}, "", url);
  TestBed.configureTestingModule({
    imports: [TestHostComponent],
    providers: realChainProviders([
      {
        path: "tenants/:tenantId/roles/:roleId/menus",
        component: RoleMenuGrantPageComponent,
      },
    ]),
  });
  // SelectionStore 是 root 单例（构造时一次 hydrate，跨用例残留）——每次渲染前
  // 显式归位当前应用（configureTestingModule 之后 inject 是本仓既定姿势），
  // 语义等价 react 每渲染新 SelectionProvider 的默认 lab-management
  TestBed.inject(SelectionStoreService).setSelectedApp({
    id: APP_CODE,
    name: "建筑工程实验室管理系统",
  });
  fixture = TestBed.createComponent(TestHostComponent);
  await TestBed.inject(Router).navigateByUrl(url);
  await settle(fixture);
}

function fnButton(dataFn: string): HTMLButtonElement | undefined {
  return [...document.querySelectorAll<HTMLButtonElement>("button")].find(
    (b) => b.getAttribute("data-fn") === dataFn,
  );
}

async function waitGrantRows(
  count = menusByAppCode(APP_CODE).length,
): Promise<HTMLElement[]> {
  await waitFor(
    () => {
      fixture.detectChanges();
      expect(document.querySelectorAll('[data-testid="menu-grant-row"]').length).toBe(
        count,
      );
    },
    { timeout: 30_000 },
  );
  return [...document.querySelectorAll<HTMLElement>('[data-testid="menu-grant-row"]')];
}

beforeEach(async () => {
  localStorage.clear();
  installRealChain();
  const created = await createTestRole();
  testRoleId = created.id;
  testRoleCode = created.code;
  // 把 acme admin 的种子授权集灌进临时角色（只写 TEST- 行）：初始勾选数断言
  // 继续锚种子契约值（acmeAdminGrantCount），而状态承载不借种子角色
  await putGrant(testRoleId, seedGrant());
}, 60_000);

afterEach(async () => {
  await purgeTestRoles();
});

describe("角色菜单授权页", () => {
  // 镜像 nextjs 批 14：描述 = 角色 角色名（代码）；不出 roleId 前缀与租户段
  it("页头描述显示 角色名（roleCode），不出 roleId 与租户段", async () => {
    await renderGrant();
    await waitGrantRows();
    fixture.detectChanges();
    const body = document.body.textContent ?? "";
    expect(body).toContain("授权页临时角色");
    expect(body).toMatch(new RegExp(`（${testRoleCode}）`));
    expect(body).not.toContain(testRoleId.slice(0, 8));
    expect(body).not.toContain("ACME Corp");
  }, 40_000);

  // 镜像 nextjs 批 19/20：页内应用下拉移除、摘要卡片删除；只显示当前应用的菜单
  it("只显示当前应用的菜单，无授权摘要卡片", async () => {
    await renderGrant();
    const rows = await waitGrantRows();
    expect(rows).toHaveLength(menusByAppCode(APP_CODE).length);
    expect(document.querySelector('[data-testid="role-grant-app-select"]')).toBeNull();
    expect(document.body.textContent).not.toContain("当前授权摘要");
  }, 40_000);

  // 镜像 nextjs 批 15：菜单树形显示——父在前、子缩进（data-depth）
  it("菜单按树形渲染：顶级 depth 0，子菜单 depth 1 且排其父之后", async () => {
    await renderGrant();
    const rows = await waitGrantRows();
    expect(rows[0]!.getAttribute("data-depth")).toBe("0");
    const childIdx = rows.findIndex((r) => r.getAttribute("data-depth") === "1");
    expect(childIdx).toBeGreaterThan(0);
    let parentIdx = -1;
    for (let i = 0; i < childIdx; i++) {
      if (rows[i]!.getAttribute("data-depth") === "0") parentIdx = i;
    }
    expect(parentIdx).toBeGreaterThan(-1);
    expect(parentIdx).toBeLessThan(childIdx);
  }, 40_000);

  // 镜像 nextjs 批 20：头部应用切换器选中项即数据源——2026-12-28 人裁 erp/crm
  // 剔除后切应用用例改锚 saas-console（种子无菜单）空态。
  it("跟随头部应用切换器：选中 saas-console 时渲染空态且不含 lab 菜单行", async () => {
    await renderGrant();
    TestBed.inject(SelectionStoreService).setSelectedApp({
      id: "saas-console",
      name: "SaaS 控制台",
    });
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(document.body.textContent).toContain("暂无菜单");
        expect(document.querySelectorAll('[data-testid="menu-grant-row"]').length).toBe(
          0,
        );
      },
      { timeout: 30_000 },
    );
    // lab-management 菜单不得混入（种子 lab 首行抽锚）
    const labFirst = menusByAppCode(APP_CODE)[0]!;
    expect(document.body.textContent).not.toContain(labFirst.title);
  }, 40_000);

  // 已授权勾选保持：checkbox 状态反映真授权集。种子 acme admin 授权 = lab 全部
  // 28 项——「勾选+不勾」同屏在 lab 页面天然不存在，故本用例对 TEST- 角色
  // 第二次 PUT 只授 1 项（仍只写 TEST- 行），再断言勾选/不勾各一。
  it("已授权菜单 checkbox 勾选，未授权菜单不勾", async () => {
    const labMenus = menusByAppCode(APP_CODE);
    const onlyGranted = labMenus[0]!;
    await putGrant(testRoleId, [onlyGranted.id]);
    await renderGrant();
    const rows = await waitGrantRows();
    const checkedRow = rows.find(
      (r) => r.getAttribute("data-menu-id") === onlyGranted.id,
    );
    const uncheckedRow = rows.find(
      (r) => r.getAttribute("data-menu-id") === labMenus[1]!.id,
    );
    expect(checkedRow).toBeTruthy();
    expect(uncheckedRow).toBeTruthy();
    expect(
      (checkedRow!.querySelector('input[type="checkbox"]') as HTMLInputElement).checked,
    ).toBe(true);
    expect(
      (uncheckedRow!.querySelector('input[type="checkbox"]') as HTMLInputElement).checked,
    ).toBe(false);
  }, 40_000);

  it("清空按钮挂授权清空锚", async () => {
    await renderGrant();
    await waitGrantRows();
    expect(fnButton("M00.F04.I04")).toBeTruthy();
  }, 40_000);

  it("保存按钮初始显示预灌授权数（锚种子授权集规模）", async () => {
    await renderGrant();
    await waitGrantRows();
    const save = fnButton("M00.F04.I03")!;
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(save.textContent?.trim()).toBe(`保存 (${acmeAdminGrantCount()})`);
      },
      { timeout: 10_000 },
    );
  }, 40_000);

  it("清空按钮把保存按钮数字归零", async () => {
    await renderGrant();
    await waitGrantRows();
    const clear = fnButton("M00.F04.I04")!;
    clear.click();
    const save = fnButton("M00.F04.I03")!;
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(save.textContent?.trim()).toBe("保存 (0)");
      },
      { timeout: 10_000 },
    );
  }, 40_000);

  // 2026-12-06 人裁 bug 修复家族形回放（react c8d9ed7 / nextjs 88dc3f4 / vue 363bbe6
  // 同款钉面）：用户清空后 grant 数据（重）到达不得冲掉编辑。覆盖式 effect
  // （grantQ.data 换对象即整组重置 granted）会把计数冲回 N。invalidateQueries
  // 驱动真链路 refetch 确定性重到达。
  it("清空后 grant 数据重到达不冲掉用户清空（覆盖式 effect 钉面）", async () => {
    await renderGrant();
    await waitGrantRows();
    const save = fnButton("M00.F04.I03")!;
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(save.textContent?.trim()).toBe(`保存 (${acmeAdminGrantCount()})`);
      },
      { timeout: 10_000 },
    );
    fnButton("M00.F04.I04")!.click();
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(save.textContent?.trim()).toBe("保存 (0)");
      },
      { timeout: 10_000 },
    );
    const qc = TestBed.inject(QueryClient);
    await qc.invalidateQueries();
    await waitFor(
      () => {
        expect(qc.isFetching()).toBe(0);
      },
      { timeout: 30_000 },
    );
    fixture.detectChanges();
    expect(save.textContent?.trim()).toBe("保存 (0)");
  }, 60_000);

  // 终审 Important 钉面：保存成功 toast 恰 1 次——mutation 面无 toast，
  // save() 是唯一 toast 面（双份=手动 mutation 残留旧 toast）
  it("保存成功后成功 toast 恰好弹一次「菜单授权已保存」", async () => {
    await renderGrant();
    await waitGrantRows();
    const toast = TestBed.inject(ToastService);
    const successSpy = vi.spyOn(toast, "success");
    const save = fnButton("M00.F04.I03")!;
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(save.textContent?.trim()).toBe(`保存 (${acmeAdminGrantCount()})`);
      },
      { timeout: 10_000 },
    );
    save.click();
    await waitFor(
      () => {
        expect(successSpy).toHaveBeenCalledWith("菜单授权已保存");
      },
      { timeout: 10_000 },
    );
    expect(successSpy.mock.calls.filter((c) => c[0] === "菜单授权已保存")).toHaveLength(
      1,
    );
  }, 40_000);

  it("勾选未授权菜单后保存：真 PUT 落库（读回验证，TEST- 行承载）", async () => {
    // 2026-12-28 人裁 erp/crm 剔除后「预灌授权外的 erp 菜单」不复存在——改 lab
    // 页面部分授权：TEST- 角色重灌 seedGrant 去掉一个 lab 菜单，勾回该项即
    // 未授权菜单勾选→保存路径（默认应用 lab-management，无需切应用）。
    const grant = seedGrant();
    const labMenus = menusByAppCode(APP_CODE);
    const target = labMenus.find((m) => grant.includes(m.id))!;
    const partial = grant.filter((id) => id !== target.id);
    expect(partial.length).toBe(grant.length - 1);
    await putGrant(testRoleId, partial);
    await renderGrant();
    const rows = await waitGrantRows(labMenus.length);
    const save = fnButton("M00.F04.I03")!;
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(save.textContent?.trim()).toBe(`保存 (${partial.length})`);
      },
      { timeout: 10_000 },
    );
    const row = rows.find((r) => r.getAttribute("data-menu-id") === target.id)!;
    expect(row).toBeTruthy();
    const checkbox = row!.querySelector<HTMLInputElement>('input[type="checkbox"]');
    expect(checkbox).toBeTruthy();
    checkbox!.click();
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(save.textContent?.trim()).toBe(`保存 (${partial.length + 1})`);
      },
      { timeout: 10_000 },
    );
    save.click();
    // 真 PUT 后读回：授权集含目标菜单（PUT 路由冷编译实测可达 20s+，轮询窗口给足）
    const grantPath = `/api/v1/tenants/${TENANT_ID}/roles/${testRoleId}/menus?clientId=`;
    await waitFor(
      async () => {
        const res = await api(grantPath);
        expect(res.ok).toBeTruthy();
        const body = (await res.json()) as { menuIds: string[] };
        expect(body.menuIds).toContain(target.id);
        expect(body.menuIds.length).toBe(partial.length + 1);
      },
      { timeout: 45_000 },
    );
  }, 60_000);
});

// —— WDG 2026-12-06 直修批：行级键盘路径 + 授权 checkbox 可辨识——
// 行点击 toggle 无键盘等价（tabindex 缺失）；checkbox 无关联 label 读屏只报「复选框」。
describe("授权页键盘路径与可辨识性", () => {
  it("授权行可聚焦（tabindex=0），Enter 与点击同效切换授权", async () => {
    await renderGrant();
    const rows = await waitGrantRows();
    const target = rows[0]!;
    expect(target.getAttribute("tabindex")).toBe("0");
    const before = target.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
    const beforeChecked = before.checked;
    target.focus();
    target.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    await waitFor(
      () => {
        fixture.detectChanges();
        const after = target.querySelector<HTMLInputElement>('input[type="checkbox"]')!;
        expect(after.checked).toBe(!beforeChecked);
      },
      { timeout: 10_000 },
    );
  }, 40_000);

  it("授权 checkbox 挂菜单名 aria-label（读屏可辨识，不裸报「复选框」）", async () => {
    await renderGrant();
    const rows = await waitGrantRows();
    for (const row of rows) {
      const cb = row.querySelector<HTMLInputElement>('input[type="checkbox"]');
      expect(cb).toBeTruthy();
      // 菜单名 = .rg-title 内层 span（外层含展开箭头按钮 ▾/▸ 字符）
      const title = row.querySelector(".rg-title span:last-of-type")!.textContent!.trim();
      expect(cb!.getAttribute("aria-label")).toBe(title);
    }
  }, 40_000);
});
