# SaaS 多租户多应用身份平台 Angular

[English](README.md) | 简体中文 | [繁體中文](README.zh-TW.md) | [日本語](README.ja.md)

SaaS 多租户多应用身份平台 Angular（`saas-identity-platform-angular`）——一句话系统定位（待补）。

本仓为《（书稿信息待补）》案例（待补）的可运行配套工程，是书稿代码块的 **source of truth**。

## 快速开始

```bash
# 按 angular 栈替换为实际命令
npm install        # 安装依赖
npm test           # 全量测试（无 Key / 无 Docker / 无网可跑）
npm run dev        # 本地开发
npm run build      # 生产构建
```

## 功能特性

按特性分点描述核心功能（见 `docs/functions/function-tree.md`）。

## 技术栈

| 技术 | 版本 |
| :--- | :--- |
| __STACK_DESC_LINE__ | |

> 依赖版本与 `version-lock.json` 的 `version_lock` 一致，不引入 lock 外的库。

## 配套书籍及章节映射

| 章 | 主题 | 对应源文件 |
| :--- | :--- | :--- |
| （待补） | | |

### 书一《Angular 22 从入门到项目实践》（卷一—卷二—卷三—卷四）

- 书稿定位：xr-know-035，第 1、2、3、4、5、6、7、8、9、10、11、12、13、14、15、16、17、18、19、20、21、22、23、24、25、26、27、28、29、30、31、32、33、34、35 章正文代码块挂本仓 `source=` 锚点
- 配套版本：`v0.1.4-20261215`（registry 冻结 tag，代码以此为准）

| 章 | 章题 | 对应源文件 |
| :--- | :--- | :--- |
| 1 | Angular 定位与核心思想 | — |
| 2 | TypeScript 前置补课 | — |
| 3 | 开发环境、项目结构与 Angular CLI | — |
| 4 | 组件与模板语法 | — |
| 5 | 组件输入输出：input()、output() 与 model() | — |
| 6 | 事件处理与模板表单基础 | — |
| 7 | 样式方案：Angular Material 与 CDK | — |
| 8 | 控制流与延迟加载：@if、@for、@switch、@defer | — |
| 9 | 信号基础：signal、computed 与 effect | — |
| 10 | 信号进阶：linkedSignal 与 toSignal | — |
| 11 | 依赖注入与 inject()、@Service()、injectAsync() | — |
| 12 | 变更检测：OnPush 策略与 zoneless 应用 | — |
| 13 | 生命周期、模板引用与 afterRenderEffect | — |
| 14 | TypeScript 与 Angular 集成 | — |
| 15 | 组件设计模式 | — |
| 16 | 表单进阶：Signal Forms 与校验 | — |
| 17 | 路由：standalone 路由、嵌套、守卫与 Resolver | — |
| 18 | HTTP 与数据获取：HttpClient、httpResource 与错误处理 | — |
| 19 | 跨层通信与状态管理：服务、信号与 Angular Query | — |
| 20 | Angular 22 新特性与 AI-ready 表面 | — |
| 21 | RxJS、管道与可观测数据流 | — |
| 22 | 性能优化策略 | — |
| 23 | 测试：Vitest、TestBed 与集成测试 | — |
| 24 | 构建、部署与环境配置 | — |
| 25 | SSR/SSG 与 Hydration | — |
| 26 | 国际化（i18n）与无障碍 | — |
| 27 | 前后端联调与 Orval 契约客户端 | — |
| 28 | 迁移指南：旧 Angular（v5–v17）到 Angular 22 | — |
| 29 | 案例一：项目立项与架构设计 | — |
| 30 | 案例一：认证、租户切换与权限路由 | — |
| 31 | 案例一：合同、基础数据与检测能力配置 | — |
| 32 | 案例一：试验流程引擎——从接样到归档 | — |
| 33 | 案例一：统计报表、测试与交付 | — |
| 34 | 案例二：SaaS 架构、多租户与统一认证 RBAC | `src/app/app-shell/tenant-switcher.ts` + `src/app/pages/login-page.html` + `src/app/pages/user-list-page.html` + `src/app/pages/user-list-page.ts` + `src/app/app-shell/user-menu.ts` + `src/app/pages/role-list-page.html` + `src/app/pages/role-menu-grant-page.html` |
| 35 | 案例二：用户管理、应用集成与全栈总结部署 | `src/app/pages/admin-users-page.html` + `src/app/pages/user-list-page.html` + `src/app/pages/tenant-applications-list-page.html` + `src/app/pages/app-list-page.html` + `src/app/pages/menu-tree-page.html` |
## 快速链接

- [CLAUDE.md](CLAUDE.md) — 开发约定与编码规范
- [系统架构.md](docs/ARCHITECTURE.md) — 结构 / 边界 / 数据流 / 决策
- [功能规格.md](docs/functions/function-tree.md) — 功能名称、描述与验收标准
- [未来开发计划](PLAN.md) — 待办与迭代方向
- [更新日志](CHANGELOG.md) — 版本变更记录
