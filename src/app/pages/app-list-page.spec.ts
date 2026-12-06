// M04 — 平台级应用列表九项收口。移植 react tests/integration/app-list.test.tsx +
// app-list-contract-shape.test.tsx（两文件并入一 spec 的两个 describe）。
// 断言锚 saas-shared seeds/oauth_client.json（lab-management / erp / crm /
// saas-console 四应用）。全部用例只读（种子行零触碰，免 fixture 清理）。
// builder 双跑指纹见 user-list-page.spec.ts 头注。it() 标题不带功能 ID 字面。
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { Router } from "@angular/router";
import { waitFor } from "@testing-library/dom";
import { Subject } from "rxjs";
import { describe, it, expect, beforeEach, vi } from "vitest";

import { AdminClientsService } from "../../api/endpoints/admin-clients/admin-clients.service";
import { AppListPageComponent } from "./app-list-page";
import {
  TestHostComponent,
  realChainProviders,
  settle,
} from "../../../tests/helpers/ng-test";
import { installRealChain, SEED, testToken } from "../../../tests/helpers/real-chain";

const API = "http://localhost:5101";

let fixture: ComponentFixture<TestHostComponent>;

async function renderApp(): Promise<void> {
  const url = "/admin/clients";
  window.history.replaceState({}, "", url);
  TestBed.configureTestingModule({
    imports: [TestHostComponent],
    providers: realChainProviders([
      { path: "admin/clients", component: AppListPageComponent },
    ]),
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

function fnButtons(dataFn: string): HTMLButtonElement[] {
  return [...document.querySelectorAll<HTMLButtonElement>("button")].filter(
    (b) => b.getAttribute("data-fn") === dataFn,
  );
}

/** 叶子元素按完整文本匹配（testing-library getAllByText 同构）。 */
function leafsByText(text: string): Element[] {
  return [...document.querySelectorAll("*")].filter(
    (el) => el.children.length === 0 && el.textContent?.trim() === text,
  );
}

async function waitAppRows(count: number): Promise<HTMLElement[]> {
  await waitFor(
    () => {
      fixture.detectChanges();
      expect(
        document.querySelectorAll('[data-testid="app-row"]').length,
      ).toBeGreaterThanOrEqual(count);
    },
    { timeout: 30_000 },
  );
  return [...document.querySelectorAll<HTMLElement>('[data-testid="app-row"]')];
}

beforeEach(() => {
  localStorage.clear();
  installRealChain();
});

describe("应用列表（平台级）", () => {
  // 2026-12-06 人裁（页面单标题收口第二批扩展）：卡片级「应用列表 (N)」复述
  // 标题退役——页头 h1 已是「应用维护」
  it("无卡片级复述标题：页面不出现「应用列表」文案", async () => {
    await renderApp();
    await waitAppRows(1);
    fixture.detectChanges();
    expect(document.querySelector(".al-card-title"), "卡片级复述标题应退役").toBeNull();
    expect(document.body.textContent).not.toContain("应用列表");
  });

  it("渲染 4 个应用行，新建按钮挂创建锚", async () => {
    await renderApp();
    await waitAppRows(SEED.apps.length);
    expect(fnButton("M04.F01.I02")).toBeTruthy();
  });

  it("应用行挂启停锚按钮", async () => {
    await renderApp();
    await waitAppRows(1);
    expect(fnButtons("M04.F02.I01").length).toBeGreaterThanOrEqual(1);
  });

  it("应用行挂删除锚按钮（每个应用 1 个）", async () => {
    await renderApp();
    await waitAppRows(1);
    expect(fnButtons("M04.F01.I05").length).toBe(SEED.apps.length);
  });

  it("应用行展示 clientId（列表精简为 Code/ClientID、名称、状态、操作）", async () => {
    await renderApp();
    await waitAppRows(1);
    for (const app of SEED.apps) {
      const hits = leafsByText(`clientId: ${app.clientId}`);
      expect(hits.length, `clientId line for ${app.clientId}`).toBe(1);
    }
  });

  it("展示种子四应用：lab-management / erp / crm / saas-console", async () => {
    await renderApp();
    await waitAppRows(1);
    for (const app of SEED.apps) {
      expect(
        leafsByText(app.clientName).length,
        `clientName ${app.clientName}`,
      ).toBeGreaterThanOrEqual(1);
    }
  });
});

describe("应用列表——契约 OAuthClient 形状", () => {
  it("真响应字段符合 OAuthClient 契约（clientId/clientName/status:number/scopes:string）", async () => {
    const res = await fetch(`${API}/api/v1/admin/clients`, {
      headers: { Authorization: `Bearer ${testToken()}` },
    });
    expect(res.ok).toBeTruthy();
    const body = (await res.json()) as { items: Array<Record<string, unknown>> };
    const items = body.items;
    expect(items.length).toBe(SEED.apps.length);
    for (const row of items) {
      expect(typeof row["clientId"]).toBe("string");
      expect(typeof row["clientName"]).toBe("string");
      expect(typeof row["status"]).toBe("number"); // ADR-0032：smallint 数字，不是 "active" 字符串
      expect(typeof row["scopes"]).toBe("string"); // 9/7 SSOT pivot：逗号分隔字符串，非数组
      expect(typeof row["autoApprove"]).toBe("boolean");
    }
    // 与种子集对齐（clientId = code 形）
    expect(items.map((r) => r["clientId"]).sort()).toEqual(
      SEED.apps.map((a) => a.clientId).sort(),
    );
  });

  it("clientName 渲染到名称列（真后端下名称不再空白）", async () => {
    await renderApp();
    await waitAppRows(1);
    for (const app of SEED.apps) {
      expect(
        leafsByText(app.clientName).length,
        `clientName ${app.clientName}`,
      ).toBeGreaterThanOrEqual(1);
    }
  });

  // 批 24 simplify 镜像：默认文案收敛后徽章两态 启用/停用。种子四应用全 active → 启用×4
  it("应用列表状态徽章显示 启用，不显示 活跃/已暂停", async () => {
    await renderApp();
    await waitAppRows(1);
    expect(leafsByText("启用").length).toBe(SEED.apps.length);
    expect(leafsByText("活跃").length).toBe(0);
    expect(leafsByText("已暂停").length).toBe(0);
  });

  it("clientId 行渲染契约 clientId 字符串", async () => {
    await renderApp();
    await waitAppRows(1);
    expect(leafsByText("clientId: lab-management").length).toBeGreaterThanOrEqual(1);
    expect(leafsByText("clientId: saas-console").length).toBeGreaterThanOrEqual(1);
  });
});

// —— 以下镜像 react tests/integration/app-list.test.tsx（批21/24 + 第三批，
// REQ-2026-038 T5）——
describe("应用维护 文案与收敛", () => {
  function buttonByText(text: string): HTMLButtonElement | undefined {
    return [...document.querySelectorAll<HTMLButtonElement>("button")].find(
      (b) => b.textContent?.trim() === text,
    );
  }

  async function openCreateDialog(): Promise<HTMLElement> {
    await renderApp();
    await waitAppRows(1);
    fixture.detectChanges();
    buttonByText("新建应用")!.click();
    return await waitFor(() => {
      fixture.detectChanges();
      const dlg = document.querySelector<HTMLElement>("mat-dialog-content");
      expect(dlg).toBeTruthy();
      return dlg!;
    });
  }

  async function openEditDialog(): Promise<HTMLElement> {
    await renderApp();
    await waitAppRows(1);
    fixture.detectChanges();
    const editBtn = [...document.querySelectorAll<HTMLButtonElement>("button")].find(
      (b) => b.getAttribute("data-fn") === "M04.F01.I04",
    );
    expect(editBtn).toBeTruthy();
    editBtn!.click();
    return await waitFor(() => {
      fixture.detectChanges();
      const dlg = document.querySelector<HTMLElement>("mat-dialog-content");
      expect(dlg).toBeTruthy();
      return dlg!;
    });
  }

  async function closeDialog(): Promise<void> {
    document.querySelector<HTMLElement>('[data-testid="crud-cancel"]')?.click();
    await settle(fixture);
  }

  // 2026-11-04 人工测试反馈（第二批）：页标题与侧边栏菜单同源——应用维护
  it("页标题显示 应用维护，不再叫 应用管理", async () => {
    await renderApp();
    await waitAppRows(1);
    fixture.detectChanges();
    const title = document.querySelector("h1.ph-title");
    expect(title?.textContent).toBe("应用维护");
    expect(document.body.textContent).not.toContain("应用管理");
  });

  // 2026-11-04 第三批：界面去英文——弹窗标签 客户端 ID/授权范围，不显示 Client ID/Scopes
  it("新建应用弹窗标签显示 客户端 ID/授权范围，不显示 Client ID/Scopes", async () => {
    const dlg = await openCreateDialog();
    expect(dlg.textContent).toContain("客户端 ID");
    expect(dlg.textContent).toContain("授权范围");
    expect(dlg.textContent).not.toContain("Client ID");
    expect(dlg.textContent).not.toContain("Scopes");
    await closeDialog();
  });

  // 批 21：契约删字段（一方应用/图标/排序 幻影字段清理）
  it("新建应用弹窗无幻影字段：一方应用/图标/排序 不出现", async () => {
    const dlg = await openCreateDialog();
    expect(dlg.textContent).not.toContain("一方应用");
    expect(dlg.textContent).not.toContain("图标");
    expect(dlg.textContent).not.toContain("排序");
    expect(dlg.textContent).toContain("客户端 ID");
    expect(dlg.textContent).toContain("状态");
    await closeDialog();
  });

  it("编辑应用弹窗无幻影字段：一方应用/图标/排序 不出现", async () => {
    const dlg = await openEditDialog();
    expect(dlg.textContent).not.toContain("一方应用");
    expect(dlg.textContent).not.toContain("图标");
    expect(dlg.textContent).not.toContain("排序");
    await closeDialog();
  });
});

// —— WDG 2026-12-06 直修批：启停 toggle in-flight 守卫——请求进行中按钮禁用，
// 连点不重复发请求（WDG：submit 请求开始前保持可用、请求中 spinner/禁用）。
describe("启停 toggle in-flight 守卫", () => {
  it("toggle 请求进行中按钮禁用且连点不重复发请求，完成后解禁", async () => {
    await renderApp();
    await waitAppRows(1);
    fixture.detectChanges();

    const svc = TestBed.inject(AdminClientsService);
    const subject = new Subject<Record<string, unknown>>();
    const spy = vi
      .spyOn(svc, "adminClientsSetClientStatus")
      .mockReturnValue(subject as never);
    try {
      fnButtons("M04.F02.I01")[0]!.click();
      fixture.detectChanges();

      const btn = fnButtons("M04.F02.I01")[0]!;
      expect(btn.disabled, "in-flight 按钮应禁用").toBe(true);
      btn.click();
      expect(spy.mock.calls.length, "in-flight 连点不得重复发请求").toBe(1);

      subject.next({});
      subject.complete();
      await waitFor(
        () => {
          fixture.detectChanges();
          expect(fnButtons("M04.F02.I01")[0]?.disabled).toBe(false);
        },
        { timeout: 10_000 },
      );
      expect(spy.mock.calls.length).toBe(1);
    } finally {
      spy.mockRestore();
    }
  }, 40_000);
});

// 2026-12-06 人工反馈：操作列 th 无对齐样式而单元格右对齐——表头「操作」与
// 列内容错位。钉面：表头必须右对齐（与内容对位）。
describe("操作列对齐", () => {
  it("操作列表头居中（人工裁定 2026-12-06），内容仍右对齐", async () => {
    await renderApp();
    await waitAppRows(SEED.apps.length);
    fixture.detectChanges();
    const th = [...document.querySelectorAll<HTMLTableCellElement>("th")].find(
      (el) => el.textContent?.trim() === "操作",
    );
    expect(th).toBeTruthy();
    expect(getComputedStyle(th!).textAlign).toBe("center");
  });
});
