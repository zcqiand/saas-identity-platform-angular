// UserMenu — 顶部栏右侧用户菜单（REQ-2026-038 T3，镜像 react 1bee32f / nextjs
// src/components/user-menu.tsx 逐字语义）。2026-11-04 人工测试反馈：登出位置改为
// 图标+用户名 chip，点击显示下拉菜单，登出功能收进下拉。
// 用户名源 = 登录会话（TenantStoreService user.username，登录响应权威携带）；
// 登出回调由 AppShell 接线（清会话 → 跳登录页），data-fn M01.F04.I06 随登出功能
// 迁移到菜单项上。
// 与 react 差异：Radix DropdownMenu → mat-menu；lucide 图标 → mat-icon。
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  output,
} from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatMenuModule } from "@angular/material/menu";
import { TenantStoreService } from "../../state/tenant-store.service";

@Component({
  selector: "app-user-menu",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, MatMenuModule],
  template: `
    <button
      mat-stroked-button
      [matMenuTriggerFor]="menu"
      data-testid="user-menu-trigger"
      class="chip"
    >
      <mat-icon class="icon">account_circle</mat-icon>
      <span class="label">{{ username() }}</span>
      <mat-icon class="icon small">unfold_more</mat-icon>
    </button>
    <mat-menu #menu="matMenu">
      <div class="menu-label">{{ username() }}</div>
      <button
        mat-menu-item
        data-testid="user-menu-logout"
        data-fn="M01.F04.I06"
        (click)="logout.emit()"
      >
        <mat-icon>logout</mat-icon>
        <span>登出</span>
      </button>
    </mat-menu>
  `,
  styles: [
    `
      .chip {
        gap: 0.5rem;
      }
      .label {
        font-weight: 500;
      }
      .icon {
        width: 1rem;
        height: 1rem;
        font-size: 1rem;
        opacity: 0.55;
      }
      .icon.small {
        transform: scale(0.75);
        opacity: 0.4;
      }
      .menu-label {
        padding: 0.5rem 1rem;
        font-size: 0.75rem;
        color: var(--color-fg);
        opacity: 0.6;
      }
    `,
  ],
})
export class UserMenu {
  private readonly tenantStore = inject(TenantStoreService);

  /** 登出回调（AppShell 接线：清会话 → 跳登录页）。 */
  readonly logout = output<void>();

  // 用户名读登录会话（login 响应权威携带 user.username）。
  // 2026-11-04 人工测试反馈「明明登录的显示未登录」：曾读 whoami 数据的 username，
  // 但 CurrentUser 契约无 username 字段（只有 id/email/memberships）——映射漂移，
  // 永远回退「未登录」。会话态与登录页同源，无需额外请求。
  readonly username = computed(() => this.tenantStore.user()?.username ?? "未登录");
}
