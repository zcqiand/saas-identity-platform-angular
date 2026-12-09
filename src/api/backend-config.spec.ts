// 后端注册表七栈扩容测试（2026-12-07 人裁批，镜像 lab-react 3f3c9fe 判据同源）。
// 入列判据=CT TARGETS 全契约管理后端 + prod 域名探活（/api/v1/admin/tenants
// 无凭据 401 + CORS 回显，2026-12-07 实测七 saas 域名全过；laravel ACAO=* 在
// Bearer 无凭据模式合法）。pure functions，无 TestBed 依赖。
import { describe, it, expect, beforeEach, afterEach } from "vitest";
import {
  BACKENDS,
  SELECTABLE_BACKENDS,
  DEFAULT_BACKEND_KEY,
  getSelectedBackend,
  resolveSelectedBackendUrl,
} from "./backend-config";

const EXPECTED_KEYS = [
  "nextjs",
  "aspnetcore",
  "springboot",
  "rails",
  "fastapi",
  "laravel",
  "go",
] as const;

describe("backend-config 七栈注册表（2026-12-07 扩容）", () => {
  it("注册表恰为七栈，顺序与家族端口表一致", () => {
    expect(BACKENDS.map((b) => b.key)).toEqual([...EXPECTED_KEYS]);
  });

  it("dev 表端口 SSOT（multi-repo-family §6，5100 段 = saas）", () => {
    const ports = Object.fromEntries(
      BACKENDS.map((b) => [b.key, new URL(b.baseUrl).port]),
    );
    expect(ports).toEqual({
      nextjs: "5101",
      aspnetcore: "5104",
      springboot: "5105",
      rails: "5106",
      fastapi: "5107",
      laravel: "5110",
      go: "5111",
    });
  });

  it("prod 表 = saas-<stack>.xiangru.uk 家族域名", () => {
    for (const b of BACKENDS) {
      expect(b.prodBaseUrl).toBe(`https://saas-${b.key}.xiangru.uk`);
    }
  });

  it("切换器可见项（测试环境=dev 档）暴露全部七栈", () => {
    expect(SELECTABLE_BACKENDS.map((b) => b.key)).toEqual([...EXPECTED_KEYS]);
  });

  it("resolveSelectedBackendUrl dev 档回落 localhost 表", () => {
    expect(resolveSelectedBackendUrl("rails")).toBe("http://localhost:5106");
    expect(resolveSelectedBackendUrl("go")).toBe("http://localhost:5111");
    expect(resolveSelectedBackendUrl("laravel")).toBe("http://localhost:5110");
    expect(resolveSelectedBackendUrl("fastapi")).toBe("http://localhost:5107");
  });
});

// 1.C-4（2026-12-09 人裁）：真默认 nextjs——浏览器无覆盖/无效覆盖归一 DEFAULT
//（「env 默认」档退役）；正典=saas-react e5637c8 同款镜像。
describe("1.C-4 真默认 nextjs 归一", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it("DEFAULT_BACKEND_KEY = nextjs（真默认，1.C-4）", () => {
    expect(DEFAULT_BACKEND_KEY).toBe("nextjs");
  });

  it("浏览器无覆盖 → 归一 nextjs（getSelectedBackend 不再返回空串）", () => {
    expect(getSelectedBackend()).toBe("nextjs");
  });

  it("浏览器无效覆盖（跨构建遗留）→ 归一 nextjs", () => {
    localStorage.setItem("saas.api.backend", "legacy-nginx");
    expect(getSelectedBackend()).toBe("nextjs");
  });
});
