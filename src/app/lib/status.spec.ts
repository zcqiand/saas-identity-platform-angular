// status.ts 唯一正本钉面（REQ-2026-038 T5 批 24 simplify 镜像 react lib/status.ts）：
// sys_user.status smallint ↔ 契约字符串映射（1=active, 2=invited, 0=disabled）。
// angular orval 生成物 SysUserStatus 已是字符串枚举，此映射当前无消费路由——
// 与 react 同款作为唯一正本锚位保留，值域漂移在此拦截。
import { describe, it, expect } from "vitest";

import { sysUserStatusFromSmallint } from "./status";

describe("sysUserStatusFromSmallint 唯一正本", () => {
  it("1=active / 2=invited / 0=disabled / 其余值兜底 active", () => {
    expect(sysUserStatusFromSmallint(1)).toBe("active");
    expect(sysUserStatusFromSmallint(2)).toBe("invited");
    expect(sysUserStatusFromSmallint(0)).toBe("disabled");
    expect(sysUserStatusFromSmallint(9)).toBe("active");
    expect(sysUserStatusFromSmallint(-1)).toBe("active");
  });
});
