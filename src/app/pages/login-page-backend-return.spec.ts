// OAuth 回跳接线钉——LoginPage 全部回跳构造收口在 redirectWithCode，
// 切换器选择以 ?backend=<key> 随跳传给 RP（2026-12-13 人裁 1.C-5 镜像波）。
//
// 接线断言走 RFC 6749 §4.1.2 已登录自动回跳路径：构造函数 hydrate 解析出
// ?code=&redirect_uri= 即 redirectWithCode 赋 href，零网络依赖——不碰真链/
// authorize，只钉 URL 构造面。href Proxy 手法镜像 react/vue 姊妹仓；
// TestBed provider stub 面覆盖构造函数的五个 inject。
// 切换器面不挂功能 ID（1.A⑯ 人裁先例：dev 诊断工具）；测试标题不带功能 ID 字面。
import { beforeEach, afterEach, describe, expect, it } from "vitest";
import { TestBed } from "@angular/core/testing";
import { Router } from "@angular/router";
import { LoginPageComponent } from "./login-page";
import { AuthService } from "../../api/endpoints/auth/auth.service";
import { OauthService } from "../../api/endpoints/oauth/oauth.service";
import { TenantStoreService } from "../../state/tenant-store.service";
import { ToastService } from "../ui/toast.service";

// jsdom window.location.href 只读 — Proxy 拦截赋值（react/vue 姊妹仓同款手法）。
// 新版 jsdom 对 Location 做品牌校验（requireImplForWrapper）：getter 直通 Proxy
// 会炸 "'get search' called on an object that is not a valid instance of
// Location"——get trap 显式把 receiver 绑回 target，set trap 只拦 href。
function interceptLocationHref(): { assigned: () => string; restore: () => void } {
  const original = window.location;
  let assignedHref = "";
  Object.defineProperty(window, "location", {
    configurable: true,
    get() {
      return new Proxy(original, {
        get(target, prop) {
          const value = Reflect.get(target, prop, target);
          return typeof value === "function" ? value.bind(target) : value;
        },
        set(target, prop, value) {
          if (prop === "href") {
            assignedHref = String(value);
            return true;
          }
          return Reflect.set(target, prop, value);
        },
      });
    },
  });
  return {
    assigned: () => assignedHref,
    restore: () =>
      Object.defineProperty(window, "location", {
        configurable: true,
        value: original,
      }),
  };
}

/** 构造 LoginPage（hydrate 路径只碰构造函数，五个 inject 全给值桩）。 */
function makeLoginPage(): LoginPageComponent {
  TestBed.configureTestingModule({
    providers: [
      { provide: Router, useValue: {} },
      { provide: TenantStoreService, useValue: {} },
      { provide: AuthService, useValue: {} },
      { provide: OauthService, useValue: {} },
      { provide: ToastService, useValue: {} },
    ],
  });
  return TestBed.createComponent(LoginPageComponent).componentInstance;
}

describe("OAuth 回跳带 backend 参数（发送端接线）", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    window.history.replaceState({}, "", "/");
    TestBed.resetTestingModule();
  });

  it("code 回跳路径：assigned href 含 code/state 且未选择时带 backend=nextjs", () => {
    const loc = interceptLocationHref();
    try {
      window.history.replaceState(
        {},
        "",
        "/login?client_id=saas-console&code=auth-code-1&redirect_uri=https%3A%2F%2Flab-angular.xiangru.uk%2Flogin&state=xyz",
      );
      makeLoginPage();
      const url = new URL(loc.assigned());
      expect(url.origin + url.pathname).toBe("https://lab-angular.xiangru.uk/login");
      expect(url.searchParams.get("code")).toBe("auth-code-1");
      expect(url.searchParams.get("state")).toBe("xyz");
      expect(url.searchParams.get("backend")).toBe("nextjs");
    } finally {
      loc.restore();
    }
  });

  it("切换器选 aspnetcore → assigned href 带 backend=aspnetcore", () => {
    const loc = interceptLocationHref();
    try {
      localStorage.setItem("saas.api.backend", "aspnetcore");
      window.history.replaceState(
        {},
        "",
        "/login?client_id=saas-console&code=auth-code-1&redirect_uri=https%3A%2F%2Flab-angular.xiangru.uk%2Flogin&state=xyz",
      );
      makeLoginPage();
      const url = new URL(loc.assigned());
      expect(url.searchParams.get("backend")).toBe("aspnetcore");
      expect(url.searchParams.get("code")).toBe("auth-code-1");
    } finally {
      loc.restore();
    }
  });
});
