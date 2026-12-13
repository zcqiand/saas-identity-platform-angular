// buildSsoReturnUrl 单测——OAuth 回跳 URL 构造（backend 参数发送端）。
//
// 2026-12-13 人裁（回传 backend 参数接线）1.C-5 镜像波：saas 登录页切换器的
// 选择随 OAuth 回跳以 ?backend=<key> 传给 RP（lab-nextjs 为接收端正典，RP 接住
// 写自家后端选择）。正典镜像 saas-nextjs tests/integration/sso-return-url.test.ts。
// 切换器面不挂功能 ID（1.A⑯ 人裁先例：dev 诊断工具）。
import { beforeEach, describe, expect, it } from "vitest";
import { buildSsoReturnUrl } from "./sso-return-url";

describe("buildSsoReturnUrl（OAuth 回跳构造，backend 参数发送端）", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("未选择时 backend=真默认 nextjs，code/state 原样透传", () => {
    expect(buildSsoReturnUrl("http://localhost:5112/login", "c-1", "s-1")).toBe(
      "http://localhost:5112/login?code=c-1&state=s-1&backend=nextjs",
    );
  });

  it("切换器选 aspnetcore → 回跳带 backend=aspnetcore", () => {
    localStorage.setItem("saas.api.backend", "aspnetcore");
    const url = new URL(buildSsoReturnUrl("http://localhost:5112/login", "c-1", "s-1"));
    expect(url.searchParams.get("backend")).toBe("aspnetcore");
    expect(url.searchParams.get("code")).toBe("c-1");
    expect(url.searchParams.get("state")).toBe("s-1");
  });

  it("state 空 → 省略 state 键（与既有回跳形状一致），backend 仍带", () => {
    const url = new URL(buildSsoReturnUrl("http://localhost:5112/login", "c-1", ""));
    expect(url.searchParams.get("state")).toBeNull();
    expect(url.searchParams.get("backend")).toBe("nextjs");
    expect(url.searchParams.get("code")).toBe("c-1");
  });
});
