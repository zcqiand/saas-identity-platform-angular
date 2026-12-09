// 后端配置 — 移植自 saas-identity-platform-react/src/api/backend-config.ts（REQ-2026-029）。
// 差异：无 Vite import.meta.env —— IS_PROD_BUILD 用 Angular isDevMode() 判
//（ng serve=dev 端口表 / ng build 默认 configuration=production → prod 域名表），
// env.VITE_API_BASE_URL 通道无构建期注入点，dev 默认值即常量 "http://localhost:5101"。

import { isDevMode } from "@angular/core";

// 七栈注册表（2026-12-07 人裁批，镜像 lab-react 3f3c9fe 同批裁定；saas 家族
// 先例=本仓首落）。入列判据=CT TARGETS 全契约管理后端 + prod 域名探活
// （/api/v1/admin/tenants 无凭据 401 + CORS 回显，2026-12-07 实测七 saas
// 域名全过；laravel ACAO=* 在 Bearer 无凭据模式合法）。不入列挂账：ktor
// （X09 槽契约缺面）、django（未进 deploy 链）。dev 端口 SSOT：
// multi-repo-family.md §6（5100 段 = saas）；prod 域名 SSOT：家族档案 saas.md。
export const BACKENDS = [
  {
    key: "nextjs",
    baseUrl: "http://localhost:5101",
    prodBaseUrl: "https://saas-nextjs.xiangru.uk",
  },
  {
    key: "aspnetcore",
    baseUrl: "http://localhost:5104",
    prodBaseUrl: "https://saas-aspnetcore.xiangru.uk",
  },
  {
    key: "springboot",
    baseUrl: "http://localhost:5105",
    prodBaseUrl: "https://saas-springboot.xiangru.uk",
  },
  {
    key: "rails",
    baseUrl: "http://localhost:5106",
    prodBaseUrl: "https://saas-rails.xiangru.uk",
  },
  {
    key: "fastapi",
    baseUrl: "http://localhost:5107",
    prodBaseUrl: "https://saas-fastapi.xiangru.uk",
  },
  {
    key: "laravel",
    baseUrl: "http://localhost:5110",
    prodBaseUrl: "https://saas-laravel.xiangru.uk",
  },
  {
    key: "go",
    baseUrl: "http://localhost:5111",
    prodBaseUrl: "https://saas-go.xiangru.uk",
  },
] as const;

function IS_PROD_BUILD(): boolean {
  return !isDevMode();
}

/** 切换器可见项：prod 构建剔除无 prodBaseUrl 的项（防旧 localStorage 残留让 find 落空）。 */
export const SELECTABLE_BACKENDS = BACKENDS.filter(
  (b) => !IS_PROD_BUILD() || b.prodBaseUrl !== null,
);

/** 按构建形态解析实际 base URL（prod 构建已确保 prodBaseUrl 非空才可见）。 */
function resolveBaseUrl(b: (typeof BACKENDS)[number]): string {
  return (IS_PROD_BUILD() && b.prodBaseUrl) || b.baseUrl;
}

/** 展示用：某后端 key 的实际 base URL（prod 构建 → prod 域名，dev → localhost）。 */
export function resolveSelectedBackendUrl(key: string): string {
  const hit = BACKENDS.find((b) => b.key === key);
  return hit ? resolveBaseUrl(hit) : "";
}

const BACKEND_LS_KEY = "saas.api.backend";

/** 真默认后端（2026-12-09 人裁 1.C-4）：「env 默认」档退役——浏览器未选择/
 *  残留无效 key 一律归一 DEFAULT；正典=saas-react e5637c8 同款镜像。 */
export const DEFAULT_BACKEND_KEY = "nextjs";

/** 当前选中的后端 key。1.C-4：浏览器未选择/无效 key（跨构建遗留）归一
 *  DEFAULT_BACKEND_KEY（本应用为纯 SPA，恒有 window；"" 分支为 SSR 语义保留）。 */
export function getSelectedBackend(): string {
  try {
    const raw = globalThis.localStorage?.getItem(BACKEND_LS_KEY) ?? "";
    if (raw && BACKENDS.some((b) => b.key === raw)) return raw;
    return typeof globalThis.window !== "undefined" ? DEFAULT_BACKEND_KEY : "";
  } catch {
    return "";
  }
}

export function setSelectedBackend(key: string): void {
  try {
    if (key) localStorage.setItem(BACKEND_LS_KEY, key);
    else localStorage.removeItem(BACKEND_LS_KEY);
  } catch {
    /* localStorage 不可用（隐私模式）：忽略 */
  }
}

export function getApiBaseUrl(): string {
  // 运行时切换优先；1.C-4 后 getSelectedBackend 恒归一注册表内 key（浏览器档），
  // find 命中；末行保留为 SSR/防御回落。
  const selected = getSelectedBackend();
  const hit = SELECTABLE_BACKENDS.find((b) => b.key === selected);
  if (hit) return resolveBaseUrl(hit);
  return "http://localhost:5101";
}

export function getApiMode(): string {
  return "nextjs";
}

/**
 * 登录页自身应用的 clientId（B 方案：?client_id= 优先，缺省回落本值）。
 * 与 react .env.example `VITE_LOGIN_CLIENT_ID=saas-console` 同值同语义；
 * angular 无构建期 env 注入点（见文件头），故以常量承载——不是 demo 字面量
 * 兜底：这是本应用（saas-console 控制台）的固定自标识，ADR-0019 禁的是
 * 租户/用户等业务身份缺失时猜值。
 */
export const LOGIN_CLIENT_ID = "saas-console";
