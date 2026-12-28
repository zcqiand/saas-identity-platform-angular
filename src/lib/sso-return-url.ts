// OAuth 回跳 URL 构造（code+state+backend 单点）。
//
// 2026-12-13 人裁（回传 backend 参数接线）1.C-5 镜像波：saas 登录页切换器的
// 选择随 OAuth 回跳以 ?backend=<key> 传给 RP——lab-nextjs 为接收端正典（RP 在
// state 校验通过后落地自家后端选择，并按既有记账链对新后端重走 SSO）。
// 正典镜像 saas-nextjs src/lib/sso-return-url.ts（angular 侧 redirect_uri 为
// lab 家族 RP，默认 localhost:5212 本地 angular dev）。
//
// backend 取调用时切换器实时值（getSelectedBackend()）：本应用纯 SPA 恒有值
// （真默认 nextjs 归一）；"" 分支为 SSR 语义保留（见 backend-config.ts）。
import { getSelectedBackend } from "../api/backend-config";
import { DEFAULT_LOCALE, getLocale } from "../i18n";

export function buildSsoReturnUrl(
  redirectUri: string,
  code: string,
  state: string,
): string {
  const target = new URL(redirectUri);
  target.searchParams.set("code", code);
  if (state) target.searchParams.set("state", state);
  const backend = getSelectedBackend();
  if (backend) target.searchParams.set("backend", backend);
  const locale = getLocale();
  if (locale !== DEFAULT_LOCALE) target.searchParams.set("locale", locale);
  return target.toString();
}
