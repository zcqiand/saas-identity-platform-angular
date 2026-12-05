// AppSwitcher — 顶部栏应用下拉（REQ-2026-038 T3，镜像 react 1bee32f / nextjs
// src/components/app-switcher.tsx 逐字语义）。2026-11-04 人工测试反馈：租户切换器
// 右侧加应用下拉框。
// 数据源 = adminClientsListClients（平台应用列表，与租户应用/应用维护页同源）；
// 选中态落 SelectionStoreService.selectedApp（localStorage saas.selected.app 持久化）。
// 纯前端选择：不切会话/token，只改「当前关注应用」上下文。
// 与 react 差异：Radix DropdownMenu → mat-menu；lucide 图标 → mat-icon。
import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatMenuModule } from "@angular/material/menu";
import { injectQuery } from "@tanstack/angular-query";
import { firstValueFrom } from "rxjs";

import { AdminClientsService } from "../../api/endpoints/admin-clients/admin-clients.service";
import {
  SelectionStoreService,
  type Selection,
} from "../../state/selection-store.service";

@Component({
  selector: "app-app-switcher",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatIconModule, MatMenuModule],
  template: `
    <button
      mat-stroked-button
      [matMenuTriggerFor]="menu"
      data-testid="app-switcher"
      class="chip"
    >
      <mat-icon class="icon">widgets</mat-icon>
      <span class="label">{{ currentName() }}</span>
      <mat-icon class="icon small">unfold_more</mat-icon>
    </button>
    <mat-menu #menu="matMenu">
      <div class="menu-label">切换应用</div>
      @for (a of apps(); track a.id ?? a.clientId) {
        <button mat-menu-item data-testid="app-option" (click)="onPick(a)">
          <mat-icon>widgets</mat-icon>
          <!-- 2026-11-04 人工测试反馈：下拉项只显示名称，不显示代码 -->
          <span class="label" data-testid="app-option-name">{{
            a.clientName ?? "—"
          }}</span>
        </button>
      }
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
export class AppSwitcher {
  private readonly adminClientsService = inject(AdminClientsService);
  private readonly selectionStore = inject(SelectionStoreService);

  private readonly clientsQ = injectQuery(() => ({
    queryKey: ["adminClientsListClients"],
    queryFn: async () => {
      const body = await firstValueFrom(
        this.adminClientsService.adminClientsListClients(),
      );
      return body.items;
    },
  }));

  private readonly apps = computed(() => this.clientsQ.data() ?? []);

  readonly selectedApp = this.selectionStore.selectedApp;

  readonly currentName = computed(() => {
    const current = this.apps().find((a) => a.clientId === this.selectedApp().id);
    return current?.clientName ?? this.selectedApp().name ?? "选择应用";
  });

  onPick(a: { clientId?: string; id?: string; clientName?: string }): void {
    const sel: Selection = {
      id: a.clientId ?? a.id ?? "",
      name: a.clientName ?? "",
    };
    this.selectionStore.setSelectedApp(sel);
  }
}
