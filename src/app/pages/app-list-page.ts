// AppListPage — M04 平台级应用管理（CRUD + 启用/停用；同时承担 OAuth client 职责）。
// 移植自 saas-identity-platform-react/src/pages/AppListPage.tsx
// （REQ-2026-029 T-2）。2026-09-12 形状收敛：契约 OAuthClient
// （clientId/clientName/status:number/scopes:string），按 clientId（code 形）寻址。
// icon/sortOrder/isFirstParty 是 react 侧行扩展列（真后端 DTO 忽略未知字段）——
// 弹窗字段保留（1:1 平行），落库以契约字段为准。
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { MatButtonModule } from "@angular/material/button";
import { MatDialog } from "@angular/material/dialog";
import { MatTableModule } from "@angular/material/table";
import { firstValueFrom } from "rxjs";
import { QueryClient, injectQuery } from "@tanstack/angular-query";

import { AdminClientsService } from "../../api/endpoints/admin-clients/admin-clients.service";
import type {
  CreateOAuthClientRequest,
  OAuthClient,
  UpdateOAuthClientRequest,
} from "../../api/endpoints/model";
import { toApiError } from "../../api/api-error";
import { EmptyStateComponent } from "../ui/empty-state.component";
import { PageHeaderComponent } from "../ui/page-header.component";
import { PageLoadingComponent } from "../ui/page-loading.component";
import { StatusBadgeComponent } from "../ui/status-badge.component";
import { ToastService } from "../ui/toast.service";
import { openConfirm } from "../ui/confirm-dialog.component";
import { type FieldDef, openCrud } from "../ui/crud-dialog.component";

const LIST_KEY = "adminClientsListClients";

const STATUS_OPTIONS = [
  { value: "1", label: "启用" },
  { value: "0", label: "停用" },
];

const FIELDS: FieldDef[] = [
  {
    name: "clientName",
    label: "名称",
    required: true,
    placeholder: "建筑工程实验室管理系统",
  },
  { name: "clientId", label: "客户端 ID", required: true, placeholder: "lab-management" },
  {
    name: "status",
    label: "状态",
    type: "select",
    required: true,
    defaultValue: "1",
    options: STATUS_OPTIONS,
  },
  {
    name: "scopesText",
    label: "授权范围（逗号分隔）",
    placeholder: "lab.read, lab.write",
  },
];

const EDIT_FIELDS: FieldDef[] = FIELDS.filter((f) => f.name !== "clientId");

/** 展示行：契约 OAuthClient（批 21：icon/sortOrder/isFirstParty 幻影字段已剔除
 * ——契约/DB/逻辑三处全无，弹窗面随 react 同批清理）。 */
type AppRow = OAuthClient;

/** 契约请求（显式交叉类型，不隐身；status 是家族 smallint 扩展）。 */
type ClientCreateInput = CreateOAuthClientRequest & {
  status?: number;
};
type ClientUpdateInput = UpdateOAuthClientRequest & {
  status?: number;
};

function scopesTextToScopes(scopesText: unknown): string {
  if (!scopesText) return "";
  return String(scopesText)
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .join(",");
}

function toClientInput(values: Record<string, unknown>): ClientCreateInput {
  return {
    // 契约 CreateOAuthClientRequest 必填：clientId/clientName/clientSecret/grantTypes/redirectUris
    clientId: String(values["clientId"] ?? "").trim(),
    clientName: String(values["clientName"] ?? "").trim(),
    clientSecret: `sec-${Math.random().toString(36).slice(2, 14)}`,
    grantTypes: "authorization_code,client_credentials",
    redirectUris: "",
    scopes: scopesTextToScopes(values["scopesText"]),
    status: Number(values["status"] ?? 1),
  };
}

@Component({
  selector: "app-app-list-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatTableModule,
    RouterLink,
    PageHeaderComponent,
    PageLoadingComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
  ],
  templateUrl: "./app-list-page.html",
  styles: [
    `
      .al-page {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
      }
      .al-card {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        background: #fff;
        padding: 1rem 1.25rem;
      }
      .al-card-title {
        font-size: 1rem;
        font-weight: 600;
        margin-bottom: 0.75rem;
      }
      .al-table-wrap {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        overflow: hidden;
      }
      .al-code {
        font-family: monospace;
        font-size: 0.75rem;
      }
      .al-code-sub {
        font-family: monospace;
        font-size: 0.625rem;
        color: #64748b;
      }
      .al-name {
        font-weight: 500;
      }
      .al-col-actions {
        /* 2026-12-06 人工反馈：th 与右对齐的单元格内容对位 */
        text-align: right;
      }
      .al-actions {
        /* td 禁 display:flex（同 tenant-list-page.ts 注）。 */
        text-align: right;
      }
      .al-actions > button + button {
        margin-left: 0.25rem;
      }
      .al-del {
        color: #dc2626;
      }
    `,
  ],
})
export class AppListPageComponent {
  private readonly api = inject(AdminClientsService);
  private readonly dialog = inject(MatDialog);
  private readonly qc = inject(QueryClient);
  private readonly toast = inject(ToastService);

  readonly displayedColumns = ["clientId", "clientName", "status", "actions"];
  readonly createFields = FIELDS;
  readonly editFields = EDIT_FIELDS;

  readonly list = injectQuery(() => ({
    queryKey: [LIST_KEY],
    queryFn: async () => {
      const res = await firstValueFrom(this.api.adminClientsListClients());
      return res.items as AppRow[];
    },
  }));

  readonly apps = computed<AppRow[]>(() => this.list.data() ?? []);

  /** status 家族约定：smallint 数字（1=启用 / 0=停用；contract-test I49 锁 0/1 往返） */
  isActive(s: number): boolean {
    return s === 1;
  }

  rowScopes(a: AppRow): string[] {
    return a.scopes ? String(a.scopes).split(",").filter(Boolean) : [];
  }

  private async invalidate(): Promise<void> {
    await this.qc.invalidateQueries({ queryKey: [LIST_KEY] });
  }

  openCreate(): void {
    openCrud(this.dialog, {
      title: "新建应用",
      description: "应用同时也是 OAuth client；创建后会自动绑定到菜单树。",
      fields: FIELDS,
      submitText: "创建",
    })
      .afterClosed()
      .subscribe(async (values) => {
        if (!values) return;
        try {
          await firstValueFrom(this.api.adminClientsCreateClient(toClientInput(values)));
          await this.invalidate();
          this.toast.success("应用已创建");
        } catch (err) {
          this.toast.error(`创建失败：${toApiError(err).message}`);
        }
      });
  }

  openEdit(a: AppRow): void {
    openCrud(this.dialog, {
      title: "编辑应用",
      fields: EDIT_FIELDS,
      initialValues: {
        clientName: a.clientName,
        status: String(a.status ?? 1),
        scopesText: this.rowScopes(a).join(", "),
      },
    })
      .afterClosed()
      .subscribe(async (values) => {
        if (!values) return;
        try {
          await firstValueFrom(
            this.api.adminClientsUpdateClient(a.clientId, {
              clientName: String(values["clientName"] ?? "").trim(),
              scopes: scopesTextToScopes(values["scopesText"]),
              status: Number(values["status"] ?? 1),
            } as ClientUpdateInput),
          );
          await this.invalidate();
          this.toast.success("应用已更新");
        } catch (err) {
          this.toast.error(`更新失败：${toApiError(err).message}`);
        }
      });
  }

  openDelete(a: AppRow): void {
    openConfirm(this.dialog, {
      title: `删除应用「${a.clientName}」？`,
      description: "应用删除将一并删除其下所有菜单。不可撤销。",
      confirmText: "删除",
      destructive: true,
    })
      .afterClosed()
      .subscribe(async (ok) => {
        if (!ok) return;
        try {
          await firstValueFrom(this.api.adminClientsDeleteClient(a.clientId));
          await this.invalidate();
          this.toast.success("应用已删除");
        } catch (err) {
          this.toast.error(`删除失败：${toApiError(err).message}`);
        }
      });
  }

  /** WDG 2026-12-06 直修批：启停 in-flight 守卫——请求进行中按钮禁用，防连点双发。 */
  readonly switchingId = signal<string>("");

  async toggleStatus(a: AppRow): Promise<void> {
    if (this.switchingId() !== "") return;
    this.switchingId.set(a.clientId);
    try {
      await firstValueFrom(
        this.api.adminClientsSetClientStatus(a.clientId, {
          status: this.isActive(a.status) ? 0 : 1,
        }),
      );
      await this.invalidate();
      this.toast.success("状态已切换");
    } catch (err) {
      this.toast.error(`状态切换失败：${toApiError(err).message}`);
    } finally {
      this.switchingId.set("");
    }
  }
}
