// AppShell — 顶栏（面包屑 + whoami 徽标 + 租户切换 + 登出）+ 左侧栏 + 主内容。
// 移植自 saas-identity-platform-react/src/components/app/app-shell.tsx（REQ-2026-029）。
// 侧边栏 `:tenantId` 占位由 SelectionStore 的 selectedTenantId 动态替换。
import { ChangeDetectionStrategy, Component, computed, inject } from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { injectQuery } from "@tanstack/angular-query";
import { MeService } from "../../api/endpoints/me/me.service";
import { SelectionStoreService } from "../../state/selection-store.service";
import { TenantStoreService } from "../../state/tenant-store.service";
import { firstValueFrom } from "rxjs";
import { buildNavItems, PATH_SEGMENT_LABELS, type NavItem } from "../nav-items";
import { AppSwitcher } from "./app-switcher";
import { BackendBadge } from "./backend-badge";
import { TenantSwitcher } from "./tenant-switcher";
import { UserMenu } from "./user-menu";

interface Crumb {
  label: string;
  to: string;
}

@Component({
  selector: "app-app-shell",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatButtonModule,
    MatIconModule,
    TenantSwitcher,
    AppSwitcher,
    UserMenu,
    BackendBadge,
  ],
  templateUrl: "./app-shell.html",
  styleUrl: "./app-shell.css",
})
export class AppShell {
  private readonly router = inject(Router);
  private readonly tenantStore = inject(TenantStoreService);
  private readonly selectionStore = inject(SelectionStoreService);
  private readonly meService = inject(MeService);

  readonly currentTenantId = this.tenantStore.currentTenantId;

  // 顶栏 whoami 徽标（M01 用户管理接线）：失败静默降级（retry:false + 条件渲染）
  private readonly whoamiQ = injectQuery(() => ({
    queryKey: ["meWhoami"],
    queryFn: () => firstValueFrom(this.meService.meWhoami()),
    retry: false,
  }));
  readonly whoami = computed(() => this.whoamiQ.data() ?? null);

  readonly navItems = computed(() => {
    const tenantForNav =
      this.selectionStore.selectedTenant().id ??
      this.currentTenantId() ??
      "00000000-0000-0000-0000-000000000001";
    return [...buildNavItems(tenantForNav)];
  });

  readonly groups = computed(() => {
    const byGroup = new Map<string, NavItem[]>();
    for (const item of this.navItems()) {
      const list = byGroup.get(item.group) ?? [];
      list.push(item);
      byGroup.set(item.group, list);
    }
    return [...byGroup.entries()].map(([name, items]) => ({ name, items }));
  });

  readonly crumbs = computed<Crumb[]>(() => this.buildBreadcrumbs(this.router.url));

  // 面包屑段名 = nav 菜单公共映射 PATH_SEGMENT_LABELS（REQ-2026-038 T4 镜像 react
  // useBreadcrumbs；2026-11-04 人工测试反馈：标签与侧边栏二级菜单同源，不再页内
  // 散落 SUB_PATH_LABEL，也不含租户名——直接 首页 > 一级菜单 > 二级菜单；
  // 跳段规则镜像 nextjs：tenants 段 / tenants 后参数段 / clients 后参数段不出现；
  // 批 14：角色下钻页只要 首页 > 租户角色——roles 后的 roleId 与 menus 段都不出现。
  // 人裁遗留（镜像 as-is）：admin 段无菜单标签 → 裸段字面渲染（react 同款）。
  private buildBreadcrumbs(pathname: string): Crumb[] {
    if (pathname === "/tenants" || pathname === "/") {
      return [{ label: "首页", to: "/tenants" }];
    }
    const segments = pathname.split("?")[0].split("/").filter(Boolean);
    const crumbs: Crumb[] = [{ label: "首页", to: "/tenants" }];
    let path = "";
    for (let i = 0; i < segments.length; i++) {
      const seg = segments[i];
      const prev = i > 0 ? segments[i - 1] : null;
      path += "/" + seg;
      if (seg === "tenants" || prev === "tenants" || prev === "clients") continue;
      if (prev === "roles" || (seg === "menus" && segments[i - 2] === "roles")) continue;
      crumbs.push({ label: PATH_SEGMENT_LABELS[seg] ?? seg, to: path });
    }
    return crumbs;
  }

  async onLogout(): Promise<void> {
    await this.tenantStore.logout();
    await this.router.navigate(["/login"]);
  }
}
