// sys_user.status smallint ↔ 契约字符串映射（家族约定 2026-09-10）：
// 1=active, 2=invited, 0=disabled。
// 批 24 simplify（REQ-2026-038 T5 镜像 react src/lib/status.ts 同名正本）：
// 此前 7 个路由各持一份私有 statusFromSmallint（值域互有出入，多数缺 2=invited），
// 本函数是唯一正本；既有路由的窄值域版本随触碰逐步收敛。
// angular 注：orval 生成物 SysUserStatus 已是字符串枚举，本映射当前无消费路由，
// 作为唯一正本锚位保留（与 react 同款），值域漂移在此拦截。
export type SysUserStatus = "active" | "invited" | "disabled";

export function sysUserStatusFromSmallint(n: number): SysUserStatus {
  if (n === 2) return "invited";
  if (n === 0) return "disabled";
  return "active";
}
