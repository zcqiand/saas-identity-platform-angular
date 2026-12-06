// index.html base href 钉面（2026-12-06 白屏事故根修）。
// 指纹：index.html 缺 <base href="/" /> 时，builder 注入的 styles.css / main.js
// 是相对路径——深链路由（如 /tenants/:id/members）刷新时浏览器将其解析为
// /tenants/:id/styles.css → 404 + text/html MIME 拒载 → 白屏；根路由 / 不受影响，
// 故平时不暴露。此 spec 从盘面读 index.html 锚 base 标签防回归。
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, it, expect } from "vitest";

describe("index.html base href", () => {
  it('挂 <base href="/">——深链路由刷新时相对资源路径不 404 白屏', () => {
    const html = readFileSync(join(process.cwd(), "src", "index.html"), "utf8");
    expect(html).toMatch(/<base\s+href="\//);
    expect(html).not.toContain('lang="en"'); // 界面中文（WDG 批裁定）
  });
});
