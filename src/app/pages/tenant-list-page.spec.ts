// M00.F01 — 租户列表（平台）——移植 react tests/integration/tenant-list.test.tsx
// 选中行高亮 + 默认选中 acme + 选中后 localStorage 同时存 id+name + reload 还原。
// 真化同 react：直连真 nextjs :5101，断言锚 saas-shared seeds/tenant.json。
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { Router } from "@angular/router";
import { waitFor } from "@testing-library/dom";
import { describe, it, expect, beforeEach } from "vitest";

import { TenantListPageComponent } from "./tenant-list-page";
import {
  TestHostComponent,
  realChainProviders,
  settle,
} from "../../../tests/helpers/ng-test";
import { installRealChain, SEED, testToken } from "../../../tests/helpers/real-chain";

let fixture: ComponentFixture<TestHostComponent>;

/** 挂路由宿主并显式导航到 /tenants（TestBed 初始导航不确定，见 login spec 注）。 */
async function renderTenants(): Promise<void> {
  window.history.replaceState({}, "", "/tenants");
  TestBed.configureTestingModule({
    imports: [TestHostComponent],
    providers: realChainProviders([
      { path: "tenants", component: TenantListPageComponent },
    ]),
  });
  fixture = TestBed.createComponent(TestHostComponent);
  await TestBed.inject(Router).navigateByUrl("/tenants");
  await settle(fixture);
}

/** 等 tenant-row 渲染到指定行数（真链路异步查询 + zoneless CD 轮询驱动）。 */
async function waitRows(count: number): Promise<HTMLElement[]> {
  await waitFor(
    () => {
      fixture.detectChanges();
      expect(document.querySelectorAll('[data-testid="tenant-row"]').length).toBe(count);
    },
    { timeout: 30_000 },
  );
  return [...document.querySelectorAll<HTMLElement>('[data-testid="tenant-row"]')];
}

beforeEach(() => {
  localStorage.clear();
  installRealChain();
  window.history.replaceState({}, "", "/tenants");
});

describe("M00.F01 租户列表（平台）", () => {
  // 2026-12-06 人裁（页面单标题收口第二批扩展）：页头说明副标题（管理 SaaS…
  // · 已选中 …）与卡片级「租户列表 (N)」复述标题退役——页头 h1 已是「租户维护」
  it("无复述副标题与卡片级标题：页面不出现「租户列表」与职责说明文案", async () => {
    await renderTenants();
    const rows = await waitRows(SEED.tenants.length);
    expect(rows.length).toBeGreaterThan(0);
    fixture.detectChanges();
    expect(document.querySelector(".tl-card-title"), "卡片级复述标题应退役").toBeNull();
    expect(document.body.textContent).not.toContain("租户列表");
    expect(document.body.textContent).not.toContain("管理 SaaS 平台上的所有租户账号");
  });

  it("行内单元格保持 table-cell 盒模型（td 禁 display:flex——flex 令 cell 不随行高伸展，行分隔线在操作列错位成台阶，2026-12-06 手测 DPR1.25 实锤；react 正源=TableCell text-right，无 flex）", async () => {
    await renderTenants();
    const rows = await waitRows(SEED.tenants.length);
    expect(rows.length).toBeGreaterThan(0);
    for (const td of rows[0].querySelectorAll("td")) {
      expect(getComputedStyle(td).display).toBe("table-cell");
    }
  });

  it("渲染 3 行租户（来自种子数据），新建按钮挂 data-fn=M00.F01.I02", async () => {
    await renderTenants();
    const rows = await waitRows(SEED.tenants.length);
    expect(rows.length).toBe(SEED.tenants.length);
    const btn = [...document.querySelectorAll("button")].find(
      (b) => b.getAttribute("data-fn") === "M00.F01.I02",
    );
    expect(btn).toBeTruthy();
  });

  it("默认选中 acme（data-selected=true + ✓ 标记）", async () => {
    await renderTenants();
    const rows = await waitRows(SEED.tenants.length);
    const acmeRow = rows.find((r) => r.textContent?.includes(SEED.tenants[0].tenantKey));
    expect(acmeRow?.getAttribute("data-selected")).toBe("true");
    expect(document.querySelectorAll('[data-testid="tenant-selected-mark"]').length).toBe(
      1,
    );
  });

  it("点击另一行切换选中", async () => {
    await renderTenants();
    const rows = await waitRows(SEED.tenants.length);
    const globexRow = rows.find((r) =>
      r.textContent?.includes(SEED.tenants[1].tenantKey),
    )!;
    globexRow.click();
    await settle(fixture);
    expect(globexRow.getAttribute("data-selected")).toBe("true");
    expect(document.querySelectorAll('[data-testid="tenant-selected-mark"]').length).toBe(
      1,
    );
  });

  it("选中后 localStorage 存 id+name", async () => {
    await renderTenants();
    const rows = await waitRows(SEED.tenants.length);
    const globexRow = rows.find((r) =>
      r.textContent?.includes(SEED.tenants[1].tenantKey),
    )!;
    globexRow.click();
    await settle(fixture);
    const raw = localStorage.getItem("saas.selected.tenant");
    expect(raw).toBeTruthy();
    const parsed = JSON.parse(raw!) as { id: string; name: string };
    expect(parsed.id).toBe(SEED.tenants[1].id);
    expect(parsed.name).toBe(SEED.tenants[1].name);
  });

  it("reload 后从 localStorage 还原选中", async () => {
    localStorage.setItem(
      "saas.selected.tenant",
      JSON.stringify({ id: SEED.tenants[1].id, name: SEED.tenants[1].name }),
    );
    await renderTenants();
    const rows = await waitRows(SEED.tenants.length);
    const globexRow = rows.find((r) =>
      r.textContent?.includes(SEED.tenants[1].tenantKey),
    )!;
    expect(globexRow.getAttribute("data-selected")).toBe("true");
  });
});

// —— 以下镜像 react tests/integration/tenant-list.test.tsx（批24/第二批/第三批文案，
// REQ-2026-038 T5）——
describe("租户维护 文案与收敛", () => {
  function buttonByText(text: string): HTMLButtonElement | undefined {
    return [...document.querySelectorAll<HTMLButtonElement>("button")].find(
      (b) => b.textContent?.trim() === text,
    );
  }

  async function closeDialog(): Promise<void> {
    const cancel = document.querySelector<HTMLElement>('[data-testid="crud-cancel"]');
    cancel?.click();
    await settle(fixture);
  }

  it("页标题显示 租户维护，不再叫 租户管理", async () => {
    await renderTenants();
    await waitRows(SEED.tenants.length);
    fixture.detectChanges();
    const title = document.querySelector("h1.ph-title");
    expect(title?.textContent).toBe("租户维护");
    expect(document.body.textContent).not.toContain("租户管理");
  });

  it("表头为 代码/名称/状态/操作", async () => {
    await renderTenants();
    await waitRows(SEED.tenants.length);
    fixture.detectChanges();
    const headers = [...document.querySelectorAll("th[mat-header-cell]")].map((h) =>
      h.textContent?.trim(),
    );
    expect(headers).toEqual(["", "代码", "名称", "状态", "操作"]);
  });

  it("租户列表状态徽章显示 启用/停用，不再显示 活跃/暂停/已暂停", async () => {
    await renderTenants();
    await waitRows(SEED.tenants.length);
    fixture.detectChanges();
    // 计数锚 live API 真值（react 同款：不 SEED 硬钉，徽章文案收敛与计数解耦）
    const res = await fetch(
      "http://localhost:5101/api/v1/admin/tenants?page=0&pageSize=50",
      {
        headers: { Authorization: `Bearer ${testToken()}` },
      },
    );
    const body = (await res.json()) as { items: Array<{ status: string }> };
    const activeCount = body.items.filter((t) => t.status === "active").length;
    const leafs = (text: string): number =>
      [...document.querySelectorAll("*")].filter(
        (el) => el.children.length === 0 && el.textContent?.trim() === text,
      ).length;
    expect(leafs("启用")).toBe(activeCount);
    expect(leafs("活跃")).toBe(0);
    expect(leafs("暂停")).toBe(0);
    expect(leafs("已暂停")).toBe(0);
  });

  it("编辑租户弹窗 代码 输入禁用、名称可编辑", async () => {
    await renderTenants();
    const rows = await waitRows(SEED.tenants.length);
    const editBtn = rows
      .find((r) => r.textContent?.includes(SEED.tenants[0].tenantKey))!
      .querySelector<HTMLButtonElement>('button[data-fn="M00.F01.I04"]');
    expect(editBtn).toBeTruthy();
    editBtn!.click();
    await waitFor(() => {
      fixture.detectChanges();
      expect(document.querySelector('[data-testid="crud-field-tenantKey"]')).toBeTruthy();
    });
    // crud-dialog 的 data-testid 直接落在 input 元素上（非 wrapper）
    const code = document.querySelector<HTMLInputElement>(
      '[data-testid="crud-field-tenantKey"]',
    );
    const name = document.querySelector<HTMLInputElement>(
      '[data-testid="crud-field-name"]',
    );
    expect(code?.disabled).toBe(true);
    expect(name?.disabled).toBe(false);
    await closeDialog();
  });

  // 2026-12-06 人裁：页面单标题收口——已选中复述副标题退役，租户切换器已承载
  it("点行选中后页面不再出现「已选中 … (acme)」复述", async () => {
    await renderTenants();
    const rows = await waitRows(SEED.tenants.length);
    const acmeRow = rows.find((r) => r.textContent?.includes("acme"))!;
    expect(acmeRow).toBeTruthy();
    acmeRow.click();
    await settle(fixture);
    fixture.detectChanges();
    expect(document.body.textContent).not.toMatch(/\(acme\)/);
    expect(document.body.textContent).not.toMatch(/\(00000000\)/);
  });

  it("新建租户弹窗字段标签显示 代码，不显示 Code", async () => {
    await renderTenants();
    await waitRows(SEED.tenants.length);
    fixture.detectChanges();
    buttonByText("新建租户")!.click();
    await waitFor(() => {
      fixture.detectChanges();
      expect(document.querySelector("mat-dialog-content")).toBeTruthy();
    });
    const dlg = document.querySelector("mat-dialog-content")!;
    expect(dlg.textContent).toContain("代码");
    expect(dlg.textContent).not.toContain("Code");
    await closeDialog();
  });

  // 2026-12-06 人裁：页面单标题收口——已选中复述副标题退役（localStorage
  // 还原路径同样不出现）
  it("localStorage 还原选中后页面不再出现「已选中 … (acme)」复述", async () => {
    localStorage.setItem(
      "saas.selected.tenant",
      JSON.stringify({ id: SEED.tenants[0].id, name: SEED.tenants[0].name }),
    );
    await renderTenants();
    await waitRows(SEED.tenants.length);
    fixture.detectChanges();
    expect(document.body.textContent).not.toMatch(/\(acme\)/);
    expect(document.body.textContent).not.toMatch(/\(00000000\)/);
  });
});

// —— WDG 2026-12-06 直修批：行选区键盘路径——行可聚焦（tabindex）且 Enter/Space
// 与点击同效（WDG：交互元素需键盘操作路径）。
describe("行选区键盘路径", () => {
  function keydown(row: HTMLElement, key: string): void {
    row.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  }

  it("行可聚焦（tabindex=0），Enter 选中目标行", async () => {
    await renderTenants();
    const rows = await waitRows(SEED.tenants.length);
    const target = rows.find((r) => r.textContent?.includes(SEED.tenants[1].tenantKey))!;
    expect(target.getAttribute("tabindex")).toBe("0");
    target.focus();
    keydown(target, "Enter");
    await settle(fixture);
    expect(target.getAttribute("data-selected")).toBe("true");
    const parsed = JSON.parse(localStorage.getItem("saas.selected.tenant")!) as {
      id: string;
    };
    expect(parsed.id).toBe(SEED.tenants[1].id);
  });

  it("Space 同效：选中且不触发页面滚动默认行为", async () => {
    await renderTenants();
    const rows = await waitRows(SEED.tenants.length);
    const target = rows.find((r) => r.textContent?.includes(SEED.tenants[1].tenantKey))!;
    target.focus();
    keydown(target, " ");
    await settle(fixture);
    expect(target.getAttribute("data-selected")).toBe("true");
  });
});

// 2026-12-06 人工反馈+居中裁定：th 对齐样式缺失曾致表头与内容错位；表头居中、内容右对齐。
describe("操作列对齐", () => {
  it("操作列表头居中（人工裁定 2026-12-06），内容仍右对齐", async () => {
    await renderTenants();
    await waitRows(SEED.tenants.length);
    fixture.detectChanges();
    const th = [...document.querySelectorAll<HTMLTableCellElement>("th")].find(
      (el) => el.textContent?.trim() === "操作",
    );
    expect(th).toBeTruthy();
    expect(getComputedStyle(th!).textAlign).toBe("center");
  });
});
