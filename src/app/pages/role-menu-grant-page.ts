// RoleMenuGrantPage — M00.F04 角色 ↔ 菜单授权（当前应用菜单树形勾选 + 保存）。
// 移植自 saas-identity-platform-react/src/pages/RoleMenuGrantPage.tsx。
// 批 14（2026-11-04 人工测试反馈）：页头描述 = 角色 角色名称（代码），不出 roleId 前缀
// 批 19（2026-11-07 人工测试反馈）：页内「选择应用」下拉移除
// 批 20（2026-11-07 人工测试反馈）：数据源 = 头部应用切换器选中项
// （SelectionStoreService.selectedApp.id 即 clientId，AppSwitcher 写入）的菜单，
//   不再拉全部应用合树；「当前授权摘要」卡片删除
// 批 15：菜单树形显示（buildTree 收敛到公共工具，REQ-2026-038 T5）。
// app 寻址统一 code 形（clientId）：真后端按 client_id 列查，行 UUID 会 404。
// granted 集合由 grantQ 数据经 effect 灌入（react useEffect 同构），勾选/清空只动
// 本地集合，保存整集 PUT；mutation 面无 toast——save() 的 toast 是唯一一份
// （终审 Important：手动 mutation 残留 onSuccess/onError toast 曾叠成双份）。
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
} from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { MatButtonModule } from "@angular/material/button";
import { MatCardModule } from "@angular/material/card";
import { MatTableModule } from "@angular/material/table";
import { toSignal } from "@angular/core/rxjs-interop";
import { firstValueFrom, map } from "rxjs";
import { QueryClient, injectQuery } from "@tanstack/angular-query";

import { ClientMenusService } from "../../api/endpoints/client-menus/client-menus.service";
import { TenantRoleMenusService } from "../../api/endpoints/tenant-role-menus/tenant-role-menus.service";
import { TenantRolesService } from "../../api/endpoints/tenant-roles/tenant-roles.service";
import type { SetSysRoleMenusRequest, SysMenu } from "../../api/endpoints/model";
import { toApiError } from "../../api/api-error";
import { SelectionStoreService } from "../../state/selection-store.service";
import { PageHeaderComponent } from "../ui/page-header.component";
import { ToastService } from "../ui/toast.service";
import { buildTree } from "../ui/tree-table";

const GRANT_KEY = "tenantRoleMenusListSysRoleMenus";

type MenuNode = SysMenu & { children: MenuNode[] };

interface GrantRow extends SysMenu {
  depth: number;
  hasChildren: boolean;
  /** 展平行剥掉 children（TS 超属性检查）；消费面只读 depth/hasChildren */
  children?: unknown;
}

function buildMenuTree(menus: SysMenu[]): MenuNode[] {
  return buildTree(menus) as unknown as MenuNode[];
}

@Component({
  selector: "app-role-menu-grant-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatCardModule, MatTableModule, PageHeaderComponent],
  templateUrl: "./role-menu-grant-page.html",
  styles: [
    `
      .rg-page {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
      }
      .rg-card {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        background: #fff;
        padding: 1rem 1.25rem;
      }
      .rg-card-title {
        font-size: 1rem;
        font-weight: 600;
        display: flex;
        align-items: baseline;
        gap: 0.5rem;
      }
      .rg-sub {
        font-size: 0.75rem;
        color: #64748b;
      }
      .rg-code {
        font-family: monospace;
      }
      .rg-table-wrap {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        overflow: hidden;
      }
      .rg-row {
        cursor: pointer;
      }
      .rg-row:hover {
        background: #f8fafc;
      }
      .rg-title {
        font-weight: 500;
        font-size: 0.875rem;
        display: inline-flex;
        align-items: center;
        gap: 0.25rem;
      }
      .rg-toggle {
        margin-right: 0.25rem;
        border: none;
        background: none;
        cursor: pointer;
        color: #94a3b8;
        padding: 0;
        width: 1rem;
        height: 1rem;
        line-height: 1rem;
      }
      .rg-path {
        font-family: monospace;
        font-size: 0.75rem;
        color: #64748b;
      }
    `,
  ],
})
export class RoleMenuGrantPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly rolesApi = inject(TenantRolesService);
  private readonly menusApi = inject(ClientMenusService);
  private readonly roleMenusApi = inject(TenantRoleMenusService);
  private readonly qc = inject(QueryClient);
  private readonly toast = inject(ToastService);
  private readonly selection = inject(SelectionStoreService);

  readonly tenantId = toSignal(
    this.route.paramMap.pipe(map((p) => p.get("tenantId") ?? "")),
    { initialValue: this.route.snapshot.paramMap.get("tenantId") ?? "" },
  );
  readonly roleId = toSignal(
    this.route.paramMap.pipe(map((p) => p.get("roleId") ?? "")),
    { initialValue: this.route.snapshot.paramMap.get("roleId") ?? "" },
  );

  /** 当前勾选集合（本地态；保存时整集 PUT）。 */
  readonly granted = signal<Set<string>>(new Set());
  readonly saving = signal(false);
  /** 用户已编辑（勾选/清空）即停覆盖式灌入——grant 数据（重）到达不冲掉编辑
   * （2026-12-06 人裁 bug 修复家族形回放；react c8d9ed7 / nextjs 88dc3f4 /
   * vue 363bbe6 同款）。 */
  private readonly dirty = signal(false);

  /** 用「collapsed」而不是「expanded」：初始空，首屏全部父级默认展开（TreeTable
   * defaultExpanded="all" 同语义）。 */
  private readonly collapsedIds = signal<Set<string>>(new Set());

  /** 批 20：数据源 = 头部应用切换器选中项（id=code 形 clientId）。 */
  readonly selectedApp = this.selection.selectedApp;

  // 批 14：角色名/代码（描述显示 角色 角色名称（代码））
  readonly roleQ = injectQuery(() => ({
    queryKey: ["tenantRolesGetSysRole", this.tenantId(), this.roleId()],
    queryFn: async () =>
      await firstValueFrom(
        this.rolesApi.tenantRolesGetSysRole(this.tenantId(), this.roleId()),
      ),
    enabled: this.tenantId() !== "" && this.roleId() !== "",
  }));
  readonly role = computed(() => this.roleQ.data() ?? null);
  readonly descriptionText = computed(() => {
    const r = this.role();
    return r ? `角色 ${r.roleName}（${r.roleCode}）` : "角色";
  });

  readonly menusQ = injectQuery(() => ({
    queryKey: [
      "roleMenuGrantMenus",
      this.tenantId(),
      this.roleId(),
      this.selectedApp().id,
    ],
    queryFn: async () =>
      await firstValueFrom(this.menusApi.clientMenusListSysMenus(this.selectedApp().id)),
    enabled:
      this.tenantId() !== "" && this.roleId() !== "" && this.selectedApp().id !== "",
  }));

  readonly grantQ = injectQuery(() => ({
    queryKey: [GRANT_KEY, this.tenantId(), this.roleId()],
    queryFn: async () =>
      await firstValueFrom(
        this.roleMenusApi.tenantRoleMenusListSysRoleMenus(
          this.tenantId(),
          this.roleId(),
          {
            clientId: "",
          },
        ),
      ),
    enabled: this.tenantId() !== "" && this.roleId() !== "",
  }));

  readonly menus = computed<SysMenu[]>(() => this.menusQ.data() ?? []);
  readonly menuCount = computed(() => this.menus().length);

  readonly rows = computed<GrantRow[]>(() => {
    const tree = buildMenuTree(this.menus());
    const parentIds = new Set<string>();
    const collect = (ns: MenuNode[]): void => {
      for (const n of ns) {
        if (n.children.length) {
          parentIds.add(n.id);
          collect(n.children);
        }
      }
    };
    collect(tree);
    const collapsed = this.collapsedIds();
    const expanded = new Set<string>();
    for (const id of parentIds) if (!collapsed.has(id)) expanded.add(id);
    const out: GrantRow[] = [];
    const flatten = (ns: MenuNode[], depth: number): void => {
      for (const n of ns) {
        const hasChildren = n.children.length > 0;
        out.push({ ...n, children: [], depth, hasChildren });
        if (hasChildren && expanded.has(n.id)) flatten(n.children, depth + 1);
      }
    };
    flatten(tree, 0);
    return out;
  });

  readonly displayedColumns = ["check", "menu", "path"];

  isExpanded(id: string): boolean {
    return !this.collapsedIds().has(id);
  }

  toggleExpand(id: string): void {
    const next = new Set(this.collapsedIds());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.collapsedIds.set(next);
  }

  constructor() {
    effect(() => {
      const d = this.grantQ.data();
      if (d && !this.dirty()) this.granted.set(new Set(d.menuIds));
    });
  }

  toggle(id: string): void {
    const next = new Set(this.granted());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    this.granted.set(next);
    this.dirty.set(true);
  }

  clearAll(): void {
    this.granted.set(new Set());
    this.dirty.set(true);
  }

  async save(): Promise<void> {
    if (this.saving()) return;
    this.saving.set(true);
    try {
      await firstValueFrom(
        this.roleMenusApi.tenantRoleMenusSetSysRoleMenus(
          this.tenantId(),
          this.roleId(),
          { menuIds: [...this.granted()] } as SetSysRoleMenusRequest,
          { clientId: "" },
        ),
      );
      await this.qc.invalidateQueries({
        queryKey: [GRANT_KEY, this.tenantId(), this.roleId()],
      });
      this.toast.success("菜单授权已保存");
    } catch (err) {
      this.toast.error(`保存失败：${toApiError(err).message}`);
    } finally {
      this.saving.set(false);
    }
  }
}
