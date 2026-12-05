// UserListPage — M00.F02/M01.F02 tenant-scoped 成员管理（列表/搜索选人直建/详情/编辑/启停/角色/移除）。
// 移植自 saas-identity-platform-react/src/pages/UserListPage.tsx（REQ-2026-038 镜像批 T1）。
// 走 tenantMembers* / adminUsers* orval 生成物 1:1；angular 契约 list 返回扁平
// TenantMemberUserView（ADR-0029 双形态归一化在契约层已收敛，无需 react 的
// normalizeMemberRow）。添加成员 = 搜索选人直建（批 18 2026-11-05 人裁：本页不再
// 创建 sys_user，邀请链随 2026-11-04 人裁退役）；编辑只走 UpdateSysUserRequest
// {email?, mobile?}（状态已移出，独立启停走 I08，批 13 两态收敛落 disabled）。
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from "@angular/core";
import { ActivatedRoute } from "@angular/router";
import { MatButtonModule } from "@angular/material/button";
import { MatCheckboxModule } from "@angular/material/checkbox";
import {
  MAT_DIALOG_DATA,
  MatDialog,
  MatDialogModule,
  MatDialogRef,
} from "@angular/material/dialog";
import { MatTableModule } from "@angular/material/table";
import { toObservable, toSignal } from "@angular/core/rxjs-interop";
import { debounceTime, firstValueFrom, map } from "rxjs";
import { QueryClient, injectQuery } from "@tanstack/angular-query";

import { AdminTenantsService } from "../../api/endpoints/admin-tenants/admin-tenants.service";
import { AdminUsersService } from "../../api/endpoints/admin-users/admin-users.service";
import { TenantMembersService } from "../../api/endpoints/tenant-members/tenant-members.service";
import { TenantRolesService } from "../../api/endpoints/tenant-roles/tenant-roles.service";
import type {
  CreateSysUserRequest,
  SysRole,
  TenantMemberStatus,
  TenantMemberUserView,
  UpdateSysUserRequest,
} from "../../api/endpoints/model";
import { toApiError } from "../../api/api-error";
import { PageHeaderComponent } from "../ui/page-header.component";
import { PageLoadingComponent } from "../ui/page-loading.component";
import { StatusBadgeComponent } from "../ui/status-badge.component";
import { EmptyStateComponent } from "../ui/empty-state.component";
import { ToastService } from "../ui/toast.service";
import { openConfirm } from "../ui/confirm-dialog.component";
import { openCrud } from "../ui/crud-dialog.component";

const LIST_KEY = "tenantMembersListTenantUsers";

/** listSysUsers 候选行（契约 SysUser 无 password 字段）。 */
interface CandidateUser {
  id: string;
  username: string;
  email?: string | null;
  status: string;
}

// 含 2：分页行为断言需要「每页 2 条」档（tenant1 种子 3 人 → 首页 2 行 + 第 2 页 1 行）
const PAGE_SIZES = [2, 5, 10, 20];

const STATUS_FILTER_OPTIONS: Array<{ value: TenantMemberStatus; label: string }> = [
  { value: "active", label: "启用" },
  { value: "invited", label: "已邀请" },
  { value: "suspended", label: "暂停" },
  { value: "disabled", label: "停用" },
];

// 编辑只走契约 UpdateSysUserRequest {email?, mobile?}——status 已移出编辑弹窗，
// 独立启停走行内按钮 + changeTenantUserStatus（M00.F02.I08）。
const EDIT_FIELDS = [
  { name: "email", label: "邮箱", required: true, placeholder: "alice@acme.io" },
  { name: "mobile", label: "手机号", placeholder: "13800000000" },
];

/** 添加成员弹窗：搜索选人直建（批 18 2026-11-05 人裁，REQ-2026-038 镜像）——
 * 候选 = 平台级用户模糊搜索（listSysUsers）；已在租户候选置灰标「已在租户中」；
 * 选中确认只传 {username, email}（重建即复用语义，不创建 sys_user、无 password）。
 * 409 ALREADY_MEMBER 竞态经 toApiError 兜可读 toast（搜索到确认之间他人加入）。 */
@Component({
  selector: "app-member-pick-dialog",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>添加成员</h2>
    <mat-dialog-content>
      <p class="dlg-hint">从平台已有用户中选择（不创建新用户）。</p>
      <input
        class="dlg-search"
        data-testid="member-search-input"
        placeholder="输入用户名或邮箱搜索"
        [value]="searchQuery()"
        (input)="onSearch($event)"
      />
      <div class="pick-list" data-testid="member-search-list">
        @if (candidatesQ.isPending()) {
          <p class="pick-empty">搜索中…</p>
        } @else if (candidates().length === 0) {
          <p class="pick-empty">未找到匹配用户（本页面只添加已有用户，不创建新用户）</p>
        } @else {
          @for (c of candidates(); track c.id) {
            <button
              type="button"
              class="pick-row"
              [class.pick-active]="picked()?.id === c.id"
              [disabled]="isMember(c)"
              (click)="picked.set(c)"
              [attr.data-testid]="'member-search-option[' + c.id + ']'"
            >
              <span>
                <span class="pick-name">{{ c.username }}</span>
                <span class="pick-email">{{ c.email }}</span>
              </span>
              @if (isMember(c)) {
                <span class="pick-intenant">已在租户中</span>
              }
            </button>
          }
        }
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>取消</button>
      <button
        mat-flat-button
        color="primary"
        data-fn="M01.F04.I03"
        data-testid="member-pick-confirm"
        [disabled]="!picked() || creating()"
        (click)="confirm()"
      >
        {{ creating() ? "添加中…" : "添加" }}
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .dlg-hint {
        margin: 0 0 12px;
        color: #64748b;
        font-size: 0.8rem;
      }
      .dlg-search {
        width: 100%;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        padding: 6px 10px;
        font-size: 0.875rem;
        margin-bottom: 8px;
        box-sizing: border-box;
      }
      .pick-list {
        max-height: 16rem;
        overflow-y: auto;
        border: 1px solid #e2e8f0;
        border-radius: 6px;
      }
      .pick-empty {
        padding: 12px;
        margin: 0;
        color: #64748b;
        font-size: 0.875rem;
      }
      .pick-row {
        display: flex;
        width: 100%;
        align-items: center;
        justify-content: space-between;
        padding: 8px 12px;
        border: none;
        background: none;
        cursor: pointer;
        text-align: left;
        font-size: 0.875rem;
      }
      .pick-row:hover:not(:disabled) {
        background: #f8fafc;
      }
      .pick-row:disabled {
        cursor: not-allowed;
        opacity: 0.5;
      }
      .pick-active {
        background: #e0f2fe;
      }
      .pick-name {
        font-weight: 500;
      }
      .pick-email {
        margin-left: 8px;
        color: #64748b;
        font-size: 0.75rem;
      }
      .pick-intenant {
        color: #d97706;
        font-size: 0.75rem;
      }
    `,
  ],
})
export class MemberPickDialogComponent {
  readonly data: { tenantId: string; memberKeys: string[] } = inject(MAT_DIALOG_DATA) as {
    tenantId: string;
    memberKeys: string[];
  };
  private readonly ref = inject(MatDialogRef);
  private readonly adminUsersApi = inject(AdminUsersService);
  private readonly membersApi = inject(TenantMembersService);
  private readonly qc = inject(QueryClient);
  private readonly toast = inject(ToastService);

  readonly searchQuery = signal("");
  // 批 24 simplify 镜像：搜索值防抖——逐键刷新候选 queryKey 会让 listSysUsers
  // 每键发一次请求（react 用 useDeferredValue，angular 等价面 = debounceTime）。
  private readonly deferredSearchQuery = toSignal(
    toObservable(this.searchQuery).pipe(debounceTime(200)),
    { initialValue: "" },
  );
  readonly picked = signal<CandidateUser | null>(null);
  readonly creating = signal(false);

  readonly candidatesQ = injectQuery(() => ({
    queryKey: ["adminUsersListSysUsers", this.deferredSearchQuery()],
    queryFn: async () => {
      const q = this.deferredSearchQuery();
      const res = await firstValueFrom(
        this.adminUsersApi.adminUsersListSysUsers({
          // 空 query 必须整键缺席——Angular HttpParams.fromObject 会把 undefined
          // 序列化成字面量 "undefined"（valueToString 模板串化，不跳过），服务端
          // contains('undefined') 永远空集（react axios 对 undefined 是整键剔除，
          // 语义在此分叉，2026-12-05 实测指纹）。
          ...(q ? { query: q } : {}),
          page: 0,
          pageSize: 20,
        }),
      );
      return res.items;
    },
  }));
  readonly candidates = computed(() => this.candidatesQ.data() ?? []);

  onSearch(event: Event): void {
    this.searchQuery.set((event.target as HTMLInputElement).value);
    this.picked.set(null);
  }

  /** 已在租户判定（username/email 任一命中，大小写不敏感）。 */
  isMember(c: CandidateUser): boolean {
    return (
      this.data.memberKeys.includes(c.username.toLowerCase()) ||
      (!!c.email && this.data.memberKeys.includes(c.email.toLowerCase()))
    );
  }

  /** 选中候选 → POST /members 挂关系（重建即复用语义，只传 username/email）。 */
  async confirm(): Promise<void> {
    const c = this.picked();
    if (!c || this.creating()) return;
    this.creating.set(true);
    try {
      await firstValueFrom(
        this.membersApi.tenantMembersCreateTenantUser(this.data.tenantId, {
          username: c.username,
          email: c.email ?? undefined,
        } as CreateSysUserRequest),
      );
      await this.qc.invalidateQueries({
        queryKey: ["tenantMembersListTenantUsers", this.data.tenantId],
      });
      this.toast.success("成员已添加");
      this.ref.close(true);
    } catch (err) {
      this.toast.error(`添加失败：${toApiError(err).message}`);
    } finally {
      this.creating.set(false);
    }
  }
}

/** 分配角色弹窗：角色多选（已选预勾选），保存走 assignTenantMemberRoles。 */
@Component({
  selector: "app-member-roles-dialog",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatCheckboxModule, MatDialogModule],
  template: `
    <h2 mat-dialog-title>分配角色：{{ data.username }}</h2>
    <mat-dialog-content>
      <div class="role-list">
        @if (data.roles.length === 0) {
          <div class="role-empty">暂无角色</div>
        }
        @for (r of data.roles; track r.id) {
          <mat-checkbox
            [attr.data-testid]="'role-opt-' + r.id"
            [checked]="data.initialRoleIds.includes(r.id)"
            (change)="toggle(r.id, $event.checked)"
          >
            {{ r.roleName }}
          </mat-checkbox>
        }
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>取消</button>
      <button
        mat-flat-button
        color="primary"
        data-testid="member-roles-submit"
        (click)="submit()"
      >
        保存角色
      </button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .role-list {
        display: flex;
        max-height: 12rem;
        flex-direction: column;
        gap: 4px;
        overflow-y: auto;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 8px;
      }
      .role-empty {
        color: #94a3b8;
        font-size: 0.75rem;
      }
    `,
  ],
})
export class MemberRolesDialogComponent {
  readonly data: { roles: SysRole[]; initialRoleIds: string[]; username: string } =
    inject(MAT_DIALOG_DATA) as {
      roles: SysRole[];
      initialRoleIds: string[];
      username: string;
    };
  private readonly ref = inject(MatDialogRef);

  private readonly selected = signal<string[]>([...this.data.initialRoleIds]);

  toggle(roleId: string, checked: boolean): void {
    const next = new Set(this.selected());
    if (checked) next.add(roleId);
    else next.delete(roleId);
    this.selected.set([...next]);
  }

  submit(): void {
    this.ref.close({ roleIds: this.selected() });
  }
}

/** 成员详情弹层：契约 TenantMemberUserView 完整信息（只读）。 */
@Component({
  selector: "app-member-detail-dialog",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatDialogModule, StatusBadgeComponent],
  template: `
    <h2 mat-dialog-title>成员详情：{{ data.detail.username }}</h2>
    <mat-dialog-content>
      <div class="detail-body" data-testid="member-detail-dialog">
        <div class="detail-row">
          <span class="k">用户名</span><span>{{ data.detail.username }}</span>
        </div>
        <div class="detail-row">
          <span class="k">邮箱</span><span>{{ data.detail.email ?? "—" }}</span>
        </div>
        <div class="detail-row">
          <span class="k">状态</span>
          <app-status-badge [status]="data.detail.status" />
        </div>
        <div class="detail-row">
          <span class="k">所属租户</span>
          <span class="mono">{{ data.detail.tenantId }}</span>
        </div>
        <div class="detail-row">
          <span class="k">角色</span><span>{{ roleText() }}</span>
        </div>
        <div class="detail-row">
          <span class="k">创建时间</span><span>{{ data.detail.createdAt }}</span>
        </div>
        <div class="detail-row">
          <span class="k">更新时间</span><span>{{ data.detail.updatedAt }}</span>
        </div>
      </div>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button mat-dialog-close>关闭</button>
    </mat-dialog-actions>
  `,
  styles: [
    `
      .detail-body {
        display: flex;
        flex-direction: column;
        gap: 8px;
        font-size: 0.875rem;
      }
      .detail-row {
        display: flex;
        justify-content: space-between;
        gap: 16px;
      }
      .k {
        color: #64748b;
      }
      .mono {
        font-family: monospace;
        font-size: 0.75rem;
      }
    `,
  ],
})
export class MemberDetailDialogComponent {
  readonly data: { detail: TenantMemberUserView; roles: SysRole[] } = inject(
    MAT_DIALOG_DATA,
  ) as {
    detail: TenantMemberUserView;
    roles: SysRole[];
  };

  readonly roleText = computed(
    () =>
      this.data.detail.roleIds
        .map((id) => this.data.roles.find((r) => r.id === id)?.roleCode)
        .filter((c): c is string => Boolean(c))
        .join("、") || "—",
  );
}

@Component({
  selector: "app-user-list-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatTableModule,
    PageHeaderComponent,
    PageLoadingComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
  ],
  templateUrl: "./user-list-page.html",
  styles: [
    `
      .ul-toolbar {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .ul-toolbar select {
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        padding: 4px 8px;
        font-size: 0.8rem;
      }
      .ul-table-wrap {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        overflow: hidden;
      }
      .ul-name {
        font-weight: 500;
      }
      .ul-email {
        color: #64748b;
      }
      .ul-rolecount {
        color: #64748b;
        font-size: 0.75rem;
      }
      .ul-actions {
        display: flex;
        justify-content: flex-end;
        gap: 0.125rem;
      }
      .ul-del {
        color: #dc2626;
      }
      .ul-pager {
        display: flex;
        align-items: center;
        justify-content: space-between;
        padding: 12px 24px;
        font-size: 0.8rem;
      }
      .ul-pager-btns {
        display: flex;
        gap: 8px;
      }
    `,
  ],
})
export class UserListPageComponent {
  private readonly route = inject(ActivatedRoute);
  private readonly membersApi = inject(TenantMembersService);
  private readonly tenantsApi = inject(AdminTenantsService);
  private readonly rolesApi = inject(TenantRolesService);
  private readonly dialog = inject(MatDialog);
  private readonly qc = inject(QueryClient);
  private readonly toast = inject(ToastService);

  readonly tenantId = toSignal(
    this.route.paramMap.pipe(map((p) => p.get("tenantId") ?? "")),
    { initialValue: this.route.snapshot.paramMap.get("tenantId") ?? "" },
  );

  readonly pageSizes = PAGE_SIZES;
  readonly statusOptions = STATUS_FILTER_OPTIONS;
  readonly displayedColumns = ["username", "email", "status", "roleCount", "actions"];

  readonly statusFilter = signal<TenantMemberStatus | "">("");
  readonly page = signal(0);
  readonly pageSize = signal(20);

  readonly tenantQ = injectQuery(() => ({
    queryKey: ["adminTenantsGetTenant", this.tenantId()],
    queryFn: async () =>
      await firstValueFrom(this.tenantsApi.adminTenantsGetTenant(this.tenantId())),
    enabled: this.tenantId() !== "",
  }));

  readonly list = injectQuery(() => ({
    queryKey: [
      LIST_KEY,
      this.tenantId(),
      this.page(),
      this.pageSize(),
      this.statusFilter(),
    ],
    queryFn: async () => {
      const sf = this.statusFilter();
      const res = await firstValueFrom(
        this.membersApi.tenantMembersListTenantUsers(this.tenantId(), {
          page: this.page(),
          pageSize: this.pageSize(),
          ...(sf ? { status: sf } : {}),
        }),
      );
      return { rows: res.items, total: res.total };
    },
    enabled: this.tenantId() !== "",
  }));

  readonly rolesQ = injectQuery(() => ({
    queryKey: ["tenantRolesListSysRoles", this.tenantId()],
    queryFn: async () => {
      const res = await firstValueFrom(
        this.rolesApi.tenantRolesListSysRoles(this.tenantId(), { clientId: "" }),
      );
      return res.items;
    },
    enabled: this.tenantId() !== "",
  }));

  readonly tenantLabel = computed(() => {
    const t = this.tenantQ.data();
    return t ? `租户 ${t.name}（${t.tenantKey}）` : "租户未知";
  });
  readonly users = computed<TenantMemberUserView[]>(() => this.list.data()?.rows ?? []);
  readonly total = computed(() => this.list.data()?.total ?? 0);
  readonly roles = computed<SysRole[]>(() => this.rolesQ.data() ?? []);

  // 已在租户判定键（username/email 任一命中，大小写不敏感）——候选弹窗打开时
  // 快照传入（列表页大小 ≤ pageSize，直接重算比 memo 更诚实，镜像 nextjs 注记）。
  readonly memberKeys = computed<string[]>(() => {
    const keys = new Set<string>();
    for (const u of this.users()) {
      keys.add(u.username.toLowerCase());
      if (u.email) keys.add(u.email.toLowerCase());
    }
    return [...keys];
  });

  // 成员域两态收敛（批 13 镜像）：列表徽章只呈现 启用/停用——存量 invited 等一并
  // 显示 停用；契约枚举不动，纯展示面（labels 覆盖 disabled 默认文案）。
  readonly twoStateLabels = { disabled: "停用" };

  onStatusFilter(event: Event): void {
    this.statusFilter.set(
      (event.target as HTMLSelectElement).value as TenantMemberStatus | "",
    );
    this.page.set(0);
  }

  onPageSize(event: Event): void {
    this.pageSize.set(Number((event.target as HTMLSelectElement).value));
    this.page.set(0);
  }

  prevPage(): void {
    this.page.set(Math.max(0, this.page() - 1));
  }

  nextPage(): void {
    this.page.set(this.page() + 1);
  }

  hasPrev(): boolean {
    return this.page() > 0;
  }

  hasNext(): boolean {
    return (this.page() + 1) * this.pageSize() < this.total();
  }

  private async invalidate(): Promise<void> {
    await this.qc.invalidateQueries({ queryKey: [LIST_KEY, this.tenantId()] });
  }

  // 批 18：添加成员 = 搜索选人，不创建用户——弹窗自持候选搜索/确认挂关系，
  // 成功后自行 invalidate（queryKey 同 LIST_KEY）+ toast。
  openCreate(): void {
    this.dialog.open(MemberPickDialogComponent, {
      data: { tenantId: this.tenantId(), memberKeys: this.memberKeys() },
      width: "520px",
    });
  }

  openEdit(u: TenantMemberUserView): void {
    openCrud(this.dialog, {
      title: "编辑用户",
      fields: EDIT_FIELDS,
      // mobile 固定空串不回填：契约 TenantMemberUserView 无 mobile 字段（无法回填）；
      // PATCH 里 undefined 会被 JSON 丢弃不清值。与 vue（回填）的 UX 分叉系契约缺口，非镜像遗漏。
      initialValues: { email: u.email ?? "", mobile: "" },
      submitText: "保存",
    })
      .afterClosed()
      .subscribe(async (values) => {
        if (!values) return;
        try {
          await firstValueFrom(
            this.membersApi.tenantMembersUpdateTenantUser(this.tenantId(), u.id, {
              email: values["email"] as string,
              mobile: values["mobile"] ? String(values["mobile"]) : undefined,
            } as UpdateSysUserRequest),
          );
          await this.invalidate();
          this.toast.success("用户已更新");
        } catch (err) {
          this.toast.error(`更新失败：${toApiError(err).message}`);
        }
      });
  }

  openRoles(u: TenantMemberUserView): void {
    this.dialog
      .open(MemberRolesDialogComponent, {
        data: { roles: this.roles(), initialRoleIds: u.roleIds, username: u.username },
      })
      .afterClosed()
      .subscribe(async (values) => {
        if (!values) return;
        try {
          await firstValueFrom(
            this.membersApi.tenantMembersAssignTenantMemberRoles(this.tenantId(), u.id, {
              roleIds: values.roleIds,
            }),
          );
          await this.invalidate();
          this.toast.success("角色已分配");
        } catch (err) {
          this.toast.error(`角色分配失败：${toApiError(err).message}`);
        }
      });
  }

  async openDetail(u: TenantMemberUserView): Promise<void> {
    try {
      const detail = await firstValueFrom(
        this.membersApi.tenantMembersGetTenantUser(this.tenantId(), u.id),
      );
      this.dialog.open(MemberDetailDialogComponent, {
        data: { detail, roles: this.roles() },
      });
    } catch (err) {
      this.toast.error(`详情加载失败：${toApiError(err).message}`);
    }
  }

  openStatusToggle(u: TenantMemberUserView): void {
    const suspending = u.status === "active";
    openConfirm(this.dialog, {
      title: `确认${suspending ? "停用" : "启用"}「${u.username}」？`,
      description: suspending
        ? "停用后该成员将无法登录本租户。"
        : "启用后该成员恢复登录本租户。",
      confirmText: "确认",
    })
      .afterClosed()
      .subscribe(async (ok) => {
        if (!ok) return;
        try {
          // 批 13 两态收敛（镜像 nextjs/react）：停用落 disabled，不再落 suspended
          await firstValueFrom(
            this.membersApi.tenantMembersChangeTenantUserStatus(this.tenantId(), u.id, {
              status: suspending ? "disabled" : "active",
            }),
          );
          await this.invalidate();
        } catch (err) {
          this.toast.error(`状态变更失败：${toApiError(err).message}`);
        }
      });
  }

  openDelete(u: TenantMemberUserView): void {
    openConfirm(this.dialog, {
      title: `移除成员「${u.username}」？`,
      description: "成员移除后不可恢复，已分配的关联角色也会一并解除。",
      confirmText: "移除",
      destructive: true,
    })
      .afterClosed()
      .subscribe(async (ok) => {
        if (!ok) return;
        try {
          await firstValueFrom(
            this.membersApi.tenantMembersDeleteTenantUser(this.tenantId(), u.id),
          );
          await this.invalidate();
          this.toast.success("成员已移除");
        } catch (err) {
          this.toast.error(`移除失败：${toApiError(err).message}`);
        }
      });
  }
}
