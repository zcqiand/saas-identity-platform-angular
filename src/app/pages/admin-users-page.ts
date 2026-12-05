// AdminUsersPage — M01.F05 平台级用户管理（REQ-2026-038 §4，2026-11-07 人裁）。
// 镜像 nextjs src/app/admin/users/page.tsx（05dae4e）。数据源 GET /api/v1/admin/users
// （listSysUsers）：全平台 sys_user 模糊搜索。只读列表——写操作（创建/状态）在
// 租户成员域（M00.F02），本页不重复。
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  signal,
} from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { MatTableModule } from "@angular/material/table";
import { firstValueFrom } from "rxjs";
import { injectQuery } from "@tanstack/angular-query";

import { AdminUsersService } from "../../api/endpoints/admin-users/admin-users.service";
import type { SysUser } from "../../api/endpoints/model";
import { EmptyStateComponent } from "../ui/empty-state.component";
import { PageHeaderComponent } from "../ui/page-header.component";
import { PageLoadingComponent } from "../ui/page-loading.component";
import { StatusBadgeComponent } from "../ui/status-badge.component";

@Component({
  selector: "app-admin-users-page",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    MatButtonModule,
    MatTableModule,
    PageHeaderComponent,
    PageLoadingComponent,
    EmptyStateComponent,
    StatusBadgeComponent,
  ],
  templateUrl: "./admin-users-page.html",
  styles: [
    `
      .au-page {
        display: flex;
        flex-direction: column;
        gap: 1.5rem;
      }
      .au-card {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        background: #fff;
        padding: 1rem 1.25rem;
      }
      .au-card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
        margin-bottom: 0.75rem;
      }
      .au-card-title {
        font-size: 1rem;
        font-weight: 600;
        margin: 0;
      }
      .au-toolbar {
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .au-search {
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        padding: 5px 10px;
        font-size: 0.875rem;
        width: 16rem;
      }
      .au-table-wrap {
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        overflow: hidden;
      }
      .au-name {
        font-weight: 500;
      }
      .au-email {
        color: #64748b;
      }
    `,
  ],
})
export class AdminUsersPageComponent {
  private readonly adminUsersApi = inject(AdminUsersService);

  readonly displayedColumns = ["username", "email", "status"];

  readonly searchInput = signal("");
  readonly query = signal("");

  readonly list = injectQuery(() => ({
    queryKey: ["adminUsersListSysUsers", this.query()],
    queryFn: async () => {
      const q = this.query();
      const res = await firstValueFrom(
        this.adminUsersApi.adminUsersListSysUsers({
          // 空 query 必须整键缺席——Angular HttpParams 会把 undefined 序列化成
          // 字面量 "undefined"（见 user-list-page 弹窗同款指纹注记）。
          ...(q ? { query: q } : {}),
          page: 0,
          pageSize: 20,
        }),
      );
      return res.items;
    },
  }));

  readonly users = computed<SysUser[]>(() => this.list.data() ?? []);

  onSearchInput(event: Event): void {
    this.searchInput.set((event.target as HTMLInputElement).value);
  }

  onSearchKeydown(event: KeyboardEvent): void {
    if (event.key === "Enter") this.onSearch();
  }

  onSearch(): void {
    this.query.set(this.searchInput().trim());
  }
}
