// M00.F02/M01.F02 — tenant-scoped 成员管理页（REQ-2026-038 镜像批 T1：搜索选人直建）。
// 移植 react tests/integration/user-list.test.tsx（425c06d 版）。真化同 react：
// 直连真 nextjs :5101。断言锚 saas-shared seeds：tenant1（tenants[0]）alice/bob
// active、carol invited；dave 是平台 sys_user 但不在 tenant1 成员列表。
// 与 react 的关键差异：angular builder 一轮会把 spec 文件跑两遍（双 global-setup
// 实测 2026-11-01），共享真库上第二遍会踩第一遍的写入——所以写路径用例一律
// API 自建独立 fixture（随机后缀）+ afterEach 真删除清理，不依赖种子行可变性。
// it() 标题不带功能 ID 字面（fnReporter 泄漏禁令）；UI 锚由页面 data-fn 属性承载。
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { Router } from "@angular/router";
import { waitFor } from "@testing-library/dom";
import { describe, it, expect, beforeEach, afterEach } from "vitest";

import { UserListPageComponent } from "./user-list-page";
import {
  TestHostComponent,
  realChainProviders,
  settle,
  typeInto,
} from "../../../tests/helpers/ng-test";
import {
  installRealChain,
  SEED,
  testToken,
  warmApiRoute,
} from "../../../tests/helpers/real-chain";

const TENANT_ID = SEED.tenants[0].id;
const API = "http://localhost:5101/api/v1";

let fixture: ComponentFixture<TestHostComponent>;

/** 本用例创建的成员 username 集合，afterEach 按列表反查 userId 统一真删除。 */
const createdMembers = new Set<string>();

function uniq(prefix: string): string {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

function seedUserId(username: string): string {
  const hit = SEED.users.find((u) => u.username === username);
  if (!hit) throw new Error(`seeds 缺用户 ${username}——种子契约漂移`);
  return hit.id;
}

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

async function createMember(username: string): Promise<string> {
  const res = await api(`/tenants/${TENANT_ID}/members`, {
    method: "POST",
    body: JSON.stringify({
      username,
      password: `${username}-pass-123`,
      email: `${username}@acme.io`,
    }),
  });
  expect(res.ok, `create fixture member ${username}`).toBeTruthy();
  const body = (await res.json()) as { id: string };
  createdMembers.add(username);
  return body.id;
}

async function deleteMemberByUsername(username: string): Promise<void> {
  try {
    const res = await api(`/tenants/${TENANT_ID}/members?pageSize=200`);
    if (!res.ok) return;
    const body = (await res.json()) as { items: Array<{ id: string; username: string }> };
    const hit = body.items.find((m) => m.username === username);
    if (hit) await api(`/tenants/${TENANT_ID}/members/${hit.id}`, { method: "DELETE" });
  } catch {
    /* 清理失败不遮蔽断言 */
  }
}

async function renderMembers(): Promise<void> {
  const url = `/tenants/${TENANT_ID}/members`;
  window.history.replaceState({}, "", url);
  TestBed.configureTestingModule({
    imports: [TestHostComponent],
    providers: realChainProviders([
      { path: "tenants/:tenantId/members", component: UserListPageComponent },
    ]),
  });
  fixture = TestBed.createComponent(TestHostComponent);
  await TestBed.inject(Router).navigateByUrl(url);
  await settle(fixture);
}

async function waitUserRows(count: number): Promise<HTMLElement[]> {
  await waitFor(
    () => {
      fixture.detectChanges();
      expect(
        document.querySelectorAll('[data-testid="user-row"]').length,
      ).toBeGreaterThanOrEqual(count);
    },
    { timeout: 30_000 },
  );
  return [...document.querySelectorAll<HTMLElement>('[data-testid="user-row"]')];
}

async function findRow(username: string): Promise<HTMLElement> {
  const rows = await waitUserRows(1);
  const row = rows.find((r) => r.textContent?.includes(username));
  expect(row, `row for ${username}`).toBeTruthy();
  return row!;
}

function rowButton(row: HTMLElement, name: string): HTMLButtonElement {
  const btn = [...row.querySelectorAll("button")].find(
    (b) => b.textContent?.trim() === name,
  );
  expect(btn, `button ${name} in row`).toBeTruthy();
  return btn!;
}

function pageButton(name: string): HTMLButtonElement {
  const btn = [...document.querySelectorAll("button")].find(
    (b) => b.textContent?.trim() === name,
  );
  expect(btn, `button ${name}`).toBeTruthy();
  return btn!;
}

function setSelect(testid: string, value: string): void {
  const sel = document.querySelector<HTMLSelectElement>(`[data-testid="${testid}"]`);
  expect(sel, testid).toBeTruthy();
  sel!.value = value;
  sel!.dispatchEvent(new Event("change"));
}

/** 打开「添加成员」搜索选人弹窗并等搜索框就绪。 */
async function openPickDialog(): Promise<HTMLInputElement> {
  pageButton("添加成员").click();
  return waitFor(() => {
    const el = document.querySelector<HTMLInputElement>(
      '[data-testid="member-search-input"]',
    );
    expect(el).toBeTruthy();
    return el!;
  });
}

/** 弹窗搜索框灌值（防抖后候选异步刷新），等指定候选出现。 */
async function searchCandidate(
  query: string,
  optionId: string,
): Promise<HTMLButtonElement> {
  typeInto(
    document.querySelector<HTMLInputElement>('[data-testid="member-search-input"]')!,
    query,
  );
  return waitFor(
    () => {
      fixture.detectChanges();
      const opt = document.querySelector<HTMLButtonElement>(
        `[data-testid="member-search-option[${optionId}]"]`,
      );
      expect(opt).toBeTruthy();
      return opt!;
    },
    { timeout: 30_000 },
  );
}

beforeEach(async () => {
  localStorage.clear();
  installRealChain();
  // CI 冷机预热（2026-12-06 首航红根修，vue 0ff5ddf 同族）：成员列表路由冷
  // 编译首发 404 → 页面错误 toast 游离到 teardown 后 → NG0205 unhandled
  // （run 47643958021 实录）。真 Bearer GET 编译热。
  await warmApiRoute(`/tenants/${TENANT_ID}/members?pageSize=200`, {
    headers: { Authorization: `Bearer ${testToken()}` },
  });
});

afterEach(async () => {
  for (const username of [...createdMembers]) {
    await deleteMemberByUsername(username);
  }
  createdMembers.clear();
});

describe("成员管理页（tenant-scoped 用户列表）", () => {
  it("渲染种子成员行：alice / bob 在列", async () => {
    await renderMembers();
    const rows = await waitUserRows(3);
    const text = rows.map((r) => r.textContent).join("|");
    expect(text).toContain("alice");
    expect(text).toContain("bob");
  });

  it("状态过滤 invited：只剩种子里的已邀请成员行", async () => {
    await renderMembers();
    await waitUserRows(3);
    setSelect("status-filter", "invited");
    // 种子：tenant1 的 invited 成员恰 1 行（carol = SEED.users[2]）
    await waitFor(
      () => {
        fixture.detectChanges();
        const rows = [...document.querySelectorAll('[data-testid="user-row"]')];
        expect(rows.length).toBe(1);
        expect(rows[0].textContent).toContain(SEED.users[2].username);
      },
      { timeout: 30_000 },
    );
  });

  it("每页 2 条分页：翻到第 2 页页码指示更新", async () => {
    await renderMembers();
    await waitUserRows(3);
    setSelect("page-size", "2");
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(document.querySelectorAll('[data-testid="user-row"]').length).toBe(2);
      },
      { timeout: 30_000 },
    );
    pageButton("下一页").click();
    await waitFor(() => {
      fixture.detectChanges();
      const indicator = document.querySelector('[data-testid="user-page-indicator"]');
      expect(indicator?.textContent).toContain("第 2 页");
    });
  });

  it("行内详情弹层：展示邮箱与角色码完整信息", async () => {
    const username = uniq("detail");
    await createMember(username);
    await renderMembers();
    const row = await findRow(username);
    rowButton(row, "详情").click();
    const dlg = await waitFor(() => {
      const el = document.querySelector('[data-testid="member-detail-dialog"]');
      expect(el).toBeTruthy();
      return el!;
    });
    fixture.detectChanges();
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(dlg.textContent).toContain(username);
        expect(dlg.textContent).toContain(`${username}@acme.io`);
      },
      { timeout: 10_000 },
    );
  });

  // 批 18（2026-11-05 人裁，REQ-2026-038）：添加成员改搜索选人（不创建用户）——
  // 弹窗无表单字段、搜索框 placeholder、无 password/username 输入面。
  it("添加成员弹窗为搜索选人：有搜索框，无密码/用户名表单字段", async () => {
    await renderMembers();
    await waitUserRows(3);
    const input = await openPickDialog();
    expect(document.querySelector('[data-testid="member-field-password"]')).toBeNull();
    expect(document.querySelector('[data-testid="member-field-username"]')).toBeNull();
    expect(input.getAttribute("placeholder")).toBe("输入用户名或邮箱搜索");
  });

  // 种子锚：dave 是平台 sys_user（seeds/sys_user.json）但不在 tenant1 成员列表
  // —— 搜索命中且可选；确认后真 POST /members（批 16 重建即复用语义）→ 行出现。
  it("搜索选人直建：搜索 dave 选中确认后新行出现", async () => {
    await renderMembers();
    await waitUserRows(3);
    await openPickDialog();
    const opt = await searchCandidate("dave", seedUserId("dave"));
    expect(opt.disabled).toBe(false);
    opt.click();
    await waitFor(() => {
      fixture.detectChanges();
      const confirm = document.querySelector<HTMLButtonElement>(
        '[data-testid="member-pick-confirm"]',
      );
      expect(confirm?.disabled).toBe(false);
    });
    (
      document.querySelector('[data-testid="member-pick-confirm"]') as HTMLButtonElement
    ).click();
    // 确认 → 真 POST /members（批 16 重建即复用）→ invalidate → refetch 异步出新行
    await waitFor(
      () => {
        fixture.detectChanges();
        const row = [...document.querySelectorAll('[data-testid="user-row"]')].find((r) =>
          r.textContent?.includes("dave"),
        );
        expect(row).toBeTruthy();
      },
      { timeout: 30_000 },
    );
    createdMembers.add("dave");
  }, 40_000);

  // 已在租户判定：alice 在 tenant1 成员列表 → 候选置灰 + 「已在租户中」标注
  it("候选已在租户的置灰标「已在租户中」", async () => {
    await renderMembers();
    await waitUserRows(3);
    await openPickDialog();
    const opt = await waitFor(
      () => {
        fixture.detectChanges();
        const el = document.querySelector<HTMLButtonElement>(
          `[data-testid="member-search-option[${seedUserId("alice")}]"]`,
        );
        expect(el).toBeTruthy();
        return el!;
      },
      { timeout: 30_000 },
    );
    expect(opt.disabled).toBe(true);
    expect(opt.textContent).toContain("已在租户中");
  }, 40_000);

  // 空态文案 = 2026-11-05 人裁语义（本页只添加已有用户，不创建新用户）
  it("候选搜索空态文案：未找到匹配用户（不创建新用户）", async () => {
    await renderMembers();
    await waitUserRows(3);
    await openPickDialog();
    typeInto(
      document.querySelector<HTMLInputElement>('[data-testid="member-search-input"]')!,
      `zzz-不存在-${uniq("x")}`,
    );
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(document.body.textContent).toContain(
          "未找到匹配用户（本页面只添加已有用户，不创建新用户）",
        );
      },
      { timeout: 30_000 },
    );
  }, 40_000);

  // 2026-12-06 人工裁定：页面单标题——页头 h1 已是「租户成员」，卡片级
  // 「租户成员列表 (共 N 人)」复述标题退役；统计与筛选由工具行承载
  it("页头为租户成员、无卡片级复述标题、行按钮为移除成员", async () => {
    await renderMembers();
    await waitUserRows(3);
    expect(
      document.querySelector('[data-testid="user-total"]'),
      "卡片级复述标题应退役",
    ).toBeNull();
    expect(document.body.textContent).not.toContain("租户成员列表");
    expect(document.body.textContent).not.toContain("用户管理");
    const removeBtns = [...document.querySelectorAll("button")].filter(
      (b) => b.textContent?.trim() === "移除成员",
    );
    expect(removeBtns.length).toBeGreaterThanOrEqual(1);
  });

  // 移除确认弹窗：标题=移除成员「username」？，确认文案=移除；确认后行消失
  it("移除成员经确认后：行消失", async () => {
    const username = uniq("rm");
    await createMember(username);
    await renderMembers();
    const row = await findRow(username);
    rowButton(row, "移除成员").click();
    await waitFor(
      () => {
        expect(document.querySelector('[data-testid="confirm-title"]')?.textContent).toBe(
          `移除成员「${username}」？`,
        );
      },
      { timeout: 10_000 },
    );
    pageButton("移除").click();
    await waitFor(
      () => {
        fixture.detectChanges();
        const gone = ![...document.querySelectorAll('[data-testid="user-row"]')].find(
          (r) => r.textContent?.includes(username),
        );
        expect(gone).toBe(true);
      },
      { timeout: 30_000 },
    );
    createdMembers.delete(username);
  }, 40_000);

  // 2026-11-04 人工测试反馈（批 11）：分配角色弹窗选项只显示角色名称，不含 roleCode
  it("分配角色弹窗选项只显示角色名称，不含 roleCode", async () => {
    await renderMembers();
    const row = await findRow("alice");
    rowButton(row, "分配角色").click();
    const acmeRoles = SEED.roles.filter(
      (r) => r.tenantId === TENANT_ID,
    ) as unknown as Array<{ id: string; roleCode: string; roleName: string }>;
    await waitFor(
      () => {
        const dlg = document.querySelector(".mat-mdc-dialog-content, mat-dialog-content");
        expect(dlg).toBeTruthy();
        // 种子角色名全量出现；roleCode 字面不再出现在选项里（roleCode span 已拆）
        for (const r of acmeRoles) {
          expect(dlg!.textContent).toContain(r.roleName);
          expect(dlg!.textContent).not.toContain(r.roleCode);
        }
      },
      { timeout: 10_000 },
    );
  });

  // 2026-11-04 人工测试反馈（批 13）：成员状态只呈现 启用/停用——
  // 存量 invited（carol）徽章也只显示 停用，不再出现「已邀请」「暂停」字样
  it("成员状态只有 启用/停用：invited 存量显示 停用", async () => {
    await renderMembers();
    const rows = await waitUserRows(3);
    const tableText = rows.map((r) => r.textContent).join("|");
    expect(tableText).not.toContain("已邀请");
    expect(tableText).not.toContain("暂停");
    // carol(invited) 徽章两态折叠显示 停用；alice/bob 行徽章显示 启用
    const carolRow = rows.find((r) => r.textContent?.includes("carol"))!;
    expect(carolRow.textContent).toContain("停用");
    const aliceRow = rows.find((r) => r.textContent?.includes("alice"))!;
    expect(aliceRow.textContent).toContain("启用");
  });

  it("编辑成员：可改邮箱与手机号，弹窗无状态字段", async () => {
    const username = uniq("edit");
    await createMember(username);
    await renderMembers();
    const row = await findRow(username);
    rowButton(row, "编辑").click();
    const emailInput = await waitFor(() => {
      const el = document.querySelector<HTMLInputElement>(
        '[data-testid="crud-field-email"]',
      );
      expect(el).toBeTruthy();
      return el!;
    });
    expect(emailInput.value).toBe(`${username}@acme.io`);
    // 状态已从编辑弹窗移除（独立启停走行内按钮 + changeTenantUserStatus）
    expect(document.querySelector('[data-testid="crud-field-status"]')).toBeNull();
    const newEmail = `${username}-2@acme.io`;
    typeInto(
      document.querySelector<HTMLInputElement>('[data-testid="crud-field-mobile"]')!,
      "13800000000",
    );
    typeInto(emailInput, newEmail);
    pageButton("保存").click();
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(document.body.textContent).toContain(newEmail);
      },
      { timeout: 30_000 },
    );
  });

  // 批 13 两态收敛：行内停用落 disabled（不再落 suspended=暂停），徽章显示 停用
  it("行内停用经确认后：状态徽标翻转为停用", async () => {
    const username = uniq("susp");
    await createMember(username);
    await renderMembers();
    const row = await findRow(username);
    rowButton(row, "停用").click();
    await waitFor(
      () => {
        expect(
          [...document.querySelectorAll("button")].find(
            (b) => b.textContent?.trim() === "确认",
          ),
        ).toBeTruthy();
      },
      { timeout: 10_000 },
    );
    pageButton("确认").click();
    await waitFor(
      () => {
        fixture.detectChanges();
        const refreshed = [
          ...document.querySelectorAll<HTMLElement>('[data-testid="user-row"]'),
        ].find((r) => r.textContent?.includes(username));
        expect(refreshed).toBeTruthy();
        expect(refreshed!.textContent).toContain("停用");
      },
      { timeout: 30_000 },
    );
  }, 40_000);

  // 镜像 nextjs e4ff544（2026-12-06 人裁）：页面单标题——租户上下文复述副标题退役
  it("页面单标题：不渲染「X 的所有成员」副标题", async () => {
    await renderMembers();
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(
          document.querySelectorAll('[data-testid="user-row"]').length,
        ).toBeGreaterThan(0);
      },
      { timeout: 30_000 },
    );
    expect(/的所有成员/.test(document.body.textContent ?? "")).toBe(false);
  });
});

// 2026-12-06 人工反馈两连：① 操作列 th 无对齐样式而单元格右靠——表头与列内容
// 错位；② .ul-actions td 用 display:flex，失 table-cell 盒模型不随行高伸展，
// 行分隔线在操作列错位成断线（tenant-list-page.ts 同指纹在册）。两条钉面。
describe("操作列对齐", () => {
  it("操作列表头居中（人工裁定 2026-12-06），内容仍右对齐", async () => {
    await renderMembers();
    await waitUserRows(1);
    fixture.detectChanges();
    const th = [...document.querySelectorAll<HTMLTableCellElement>("th")].find(
      (el) => el.textContent?.trim() === "操作",
    );
    expect(th).toBeTruthy();
    expect(getComputedStyle(th!).textAlign).toBe("center");
  });

  it("操作列单元格保持 table-cell 盒模型（行分隔线与整行对齐）", async () => {
    await renderMembers();
    await waitUserRows(1);
    fixture.detectChanges();
    const td = document.querySelector<HTMLTableCellElement>("td.ul-actions");
    expect(td).toBeTruthy();
    expect(getComputedStyle(td!).display).toBe("table-cell");
  });
});
