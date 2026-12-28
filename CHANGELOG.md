# CHANGELOG

格式参照 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。

## [Unreleased]

- chore(tree): **M00.F02.I06/I07 树行翻废弃（2026-12-08 人裁① invitations 链全家族退役的树面收口，2026-12-28 批 C 挂账清偿）**——人批 tree-change 提案（废弃类人裁，令牌单笔 Edit 翻行），生成物 orval regen 已随本批早前收口（零 invitations 残留）。门 L5 exit 0（68 条引用完整）。兄弟仓同步清单：miniprogram/react/flutter 本批同翻；go/rails/laravel/vue/swift/springboot/fastapi/contract-test 提案已挂待人批后同批翻行。
- chore(codegen): **orval regen——invitations op 退役随批（2026-12-08 人裁① invitations 链全家族退役的生成物收口，2026-12-28 批 C）**——`npx orval` regen `src/api/endpoints/`（clean 全目录）：invitations 端点 + `tenantMember`/`tenantMemberView`/`tenantMembersInviteTenantUserBody` 三模型消失；shared 契约推进随批进（AuthorizeCodeRequest 字段序等）。本仓零手写调用面（endpoints/ 全 orval-owned，页面层经 service 方法面），regen 即净，零页面改动。兄弟仓同步：saas-android（手写拆除+regen）、saas-miniprogram（手写拆除+regen）同批收官。

- fix(login): **登录页语言切换器移到登录按钮下方（2026-12-27 用户令「切换语言要放到登录按钮下面」）**——`login-page.html` 把 `<app-language-switcher>` 从 `mat-card-header` 移出，放到 `</form>` 之后、`.lp-footer` 之前（`.lp-lang-row` 包裹，`margin-top: 1rem`）；CSS 删除原 `.lp-lang` 固定 9.5rem 列宽规则（切换器本体 `.wrap { width:100% }` 与登录按钮同宽），布局不变形。登录 i18n 测试零改动。兄弟仓同步清单：saas-nextjs/react/vue/flutter/swift、lab-swift 同批回放。
- feat(i18n): **六语登录镜像波（2026-12-26，TDD red-first，全门 L0-L5 exit 0）**——同批用户需求「saas+lab 案例仓增加英/日/简/繁/德/西六语，登录时选语言并确保界面不变形」（方案 A：Phase 1 只译 UI chrome，数据库/测试数据/后端契约零改动，CT 无需同步；Phase 2 参考数据 code→label 映射挂账）。实现：零依赖 i18n 内核 `src/i18n/{messages,index}.ts`（zh-CN 默认 + zh-TW/en/ja/de/es；原生语言名；zh-CN 键集类型基；signal 驱动模板重渲染；`saas.locale` localStorage + `saas_locale` cookie 回退 + `<html lang>`；`t()` 占位符替换与 zh-CN 回退）+ `src/app/app-shell/language-switcher.ts`（登录页挂载六语选择器）+ app initializer `initLocale()`；登录页文案全量 t() 化，标题/说明/状态 `overflow-wrap:anywhere`+`word-break:break-word`，切换器 `min-w-0`+ellipsis 防长德语/西语撑破布局；BackendBadge 菜单标签本地化；登录页读 `?locale=` 合法即落地；`buildSsoReturnUrl` 仅非默认语言追加 `?locale=<code>`（默认 zh-CN 保持既有 URL 形状，backend 参数不变）。测试：`src/i18n/i18n.spec.ts` 7 例 + `src/app/pages/login-i18n.spec.ts` 5 例 + `src/lib/sso-return-url.spec.ts` locale 随行 1 例；phase lock 合规（L4 红证 → 出红区 → 实现 → 全门 L0-L5 exit 0）。兄弟仓同步清单：saas-nextjs 试点先行；saas-react / saas-vue 本轮同批收官；跨仓共享 i18n SSOT 升格 shared 需人批；Phase 2 参考数据翻译挂账。

### 截图审核批①：crud-dialog 空必填守卫（2026-12-21）

- **端间真分歧修复（截图审核 tour 实机发现）**：空必填点保存弹窗直接关闭——
  nextjs/react/vue 三端均拦（弹窗停留+校验错），仅 angular 放行。根因：
  FormsModule 给 form 加 `novalidate`，`[required]` 只挂属性不拦提交，
  `submit()` 无条件 `ref.close()`。修复=`submit()` 增必填守卫（缺失项
  汇总为「请填写必填项：…」提示、不关弹窗），模板补
  `[data-testid="crud-validation-error"]` 错误提示位（右对齐红字）。
- 旧用例修正（jsdom 假绿揭穿）：「空 required 字段：提交被拦」旧形状 click
  断言在 jsdom 不派发真浏览器约束校验，且第二条只补一个必填即期待 close——
  自相矛盾，实为断言旧 bug 行为；修正为补齐全部必填再放行。新增用例
  「空必填直接 submit()」直接驱动组件方法与真机行为同源。TDD：gate L4
  真红取证（唯一红=新测试，158 绿）→ 实现 → 2/2 绿。
- 兄弟仓同步清单：无（lab-angular 弹窗为 per-feature 手写守卫形状
  `receipts-list.ts submit()` saveError+return 不 close，无同族缺陷）。

### 1.C-5 OAuth 回跳 backend 参数发送端批（2026-12-13 人裁：正典 saasp buildSsoReturnUrl）

- 登录页全部 OAuth 回跳构造收口 `src/lib/sso-return-url.ts`
  `buildSsoReturnUrl(redirectUri, code, state)`——本仓四处回跳构造
  （hydrate / authorizeAndRedirect / onSubmit 两条）天然收口在
  `redirectWithCode` 单点，委派 helper 即全覆盖；切换器选择随回跳以
  `?backend=<key>` 传给 RP（lab 侧接收端在 state 校验通过后落地自家选择）。
- TDD：`src/lib/sso-return-url.spec.ts` 3 例（helper 单测）+
  `src/app/pages/login-page-backend-return.spec.ts` 2 例（hydrate 路径零网络
  接线钉，href Proxy + TestBed provider 桩五 inject；红证 L4 TS2307 在册）。
  本仓不在 phase_paths 映射（写 spec 不入红，2026-12-06 挂账人裁缺口），红证
  由 L4 exit 1 直接在案、未走 phase.py。
- 兄弟仓同步清单：saas-react / saas-vue（发送端同形已随波）；lab-react /
  lab-vue / lab-angular（接收端落地回放）。正典=saasp。

### 1.C-4 切换器登录页收口批（2026-12-09 人裁：正典 saasp acb0443 / saas-react e5637c8 同款镜像）

- feat(backend-switcher): **真默认 nextjs 归一 + 「env 默认」项退役 + 只放登录界面 +
  下拉加宽**——①`backend-config.ts` 增 `DEFAULT_BACKEND_KEY="nextjs"` 导出，
  `getSelectedBackend` 浏览器未选择/无效 key（跨构建遗留）归一 DEFAULT（SSR ""
  语义保留），`getApiBaseUrl` 相应化简；②`backend-badge.ts` 菜单删「(env 默认)」项
  （注册表七栈候选即全部），触发器 label 兜底 `(env 默认)`→`nextjs`，mat-menu 加
  `panelClass="backend-menu-panel"` + 全局 `styles.css` `min-width: 20rem`（w-80 同值，
  overlay 容器组件样式不可达故走全局）；③挂载面：`app-shell.html/ts` 内页 sidebar-footer
  挂载撤除（import+imports+template 三删），登录页 `variant="plain"` 挂载本就在
  （2026-09-12 起），自本批起成为唯一挂载面；④`login-page.ts` 不可达文案
  `getSelectedBackend() || apiMode·env 默认` 去 env 档。
- tests：`backend-config.spec.ts` 新 describe「1.C-4 真默认 nextjs 归一」3 例（DEFAULT 值/
  无覆盖归一/无效覆盖 legacy-nginx 归一）；`login-page.spec.ts` 两例翻面（未选显示
  nextjs；「菜单无 env 默认项+无效覆盖归一+七项」替换原「切回 env 默认」例）+ 挂载面
  fs 断言例（AppShell 无·登录页有）。红证：gate L4 缺导出失败 2026-12-09（angular 栈
  不在 phase_paths 映射无锁，红证记档不入 phase.json）。
- 本仓无 ARCHITECTURE.md（历史上从未有），重制指令不适用，随 1.C-4 记档。
- 兄弟仓同步清单：lab-angular 同款（Angular 双仓形状一致；lab 侧登录页补挂=新挂载面）。

### 计数卡第三批（2026-12-08 人裁：镜像 react 4e4b2ee 同批裁定）

- refactor(ui): admin-users「用户列表 (N)」/ menu-tree「菜单树 (N 项)」卡片级复述计数
  退役——页头 h1 已承载单标题（AppListPage 第四处同款先例）。
- 兄弟仓同步清单：saas-vue（同批回放随推）。

### 后端切换器七栈扩容批（2026-12-07 人裁批：镜像 lab-react 3f3c9fe 同批裁定）

- feat(api): `BACKENDS` 三→七栈（+rails :5106 / +fastapi :5107 / +laravel :5110 /
  +go :5111），prod 域名表 `saas-<stack>.xiangru.uk`；`SELECTABLE_BACKENDS` 同步七栈。
  **本仓首落七栈注册表**（saas 家族先例；saas-react/vue 现三栈，落后 mirror debt 挂账）。
  入列判据=CT TARGETS 全契约管理后端 + prod 域名探活（2026-12-07 实测五后端 401）；
  不入列挂账：ktor（X09 槽契约缺面）、django（未进 deploy 链）。
- test(api): `backend-config.spec.ts` 5 例 TDD（红证据 `_work/red-evidence-backend-config.txt`
  →绿 5 passed）：注册表恰七栈有序 / dev 端口 SSOT 表 / prod 域名表 / SELECTABLE 七栈 /
  resolveSelectedBackendUrl dev 回落。全门 L0-L5 exit 0。
- 前置件（CORS）随四后端仓（rails/springboot/fastapi/go）deploy 脚本 saas-angular origin
  同批落盘，随下次各仓 tag deploy 生效。
- 兄弟仓同步清单：saas-react / saas-vue（三栈→七栈 mirror，另批）；lab-angular
  （lab-react 3f3c9fe 正典移植，另批）。

### CI 真 login 500 根修批（2026-12-07：JWT_TTL_SECONDS 缺失，run 47719665218 实录）

- fix(ci): test job env 补 **`JWT_TTL_SECONDS: "3600"`**（react ci.yml 同款正典，
  注释引 ADR-0019 commit 6c79c46）——首航修批（5b9c9db）后 CI 二连红同三例
  （login 真 POST→session 不落盘 / OAuth 二次回跳缺第 2 次 / tenant-switcher
  停 0001），服务端面种子/验签/同源探针全过。根因=CI nextjs sibling 无
  `.env.local`、job env 缺 TTL 键：`src/lib/jwt.ts readTtlSeconds` ADR-0019
  起 fail-fast throw → signToken 抛 → `/api/v1/auth/login` 返 500（本地 CI
  条件复现：摘 .env.local 只给 4 env 起服，服务端日志 `POST /api/v1/auth/login
500 Error: JWT_TTL_SECONDS env is required` 现行；补键复跑两 spec 全绿）。
  本批 5b9c9db 的 warm 预热对 spy-only 用例无害但**不治本**——冷编译 404
  与本根因此前两案混淆（vue 0ff5ddf 指纹先入为主），真链路服务端 500 是
  另一根。**vue 不受累**：vue 登录用例全 service 层 mock（断言 mutation
  调用），不踩服务端签发路径，缺键幸免；react ci.yml 已有同键（react 真链路
  当年撞过同墙，注释在案）。
- **排查方法注记**（挂 gate-ops 总账）：CI-only 真链路红的排查正路=本地复刻
  CI 条件（摘 sibling `.env.local`、job env 只给 ci.yml 同款键、起服看服务端
  日志），DOM 断言面只看得到「回调没跑」，服务端日志才见 500 直因。

### 首航 CI 红根修批（2026-12-07：cold-compile 404 + NG0205 双根因，run 47643958021 实录）

- fix(tests): CI 冷机 dev server 冷编译 404 根修（vue 0ff5ddf 同族正典 angular 形）——
  首航 CI（run 47643958021）本地常温全绿、CI 连红：dev server 懒编译，首个命中
  路由的请求吃冷编译 404 → 组件错误 toast → session 永不落盘 → waitFor 打满
  60s。tests/helpers/real-chain.ts 增 `with404Retry`（404 退避 500ms ×3）+
  `warmApiRoute`（真请求把路由编译热，404 视为冷编译信号重试）；login-page.spec
  （真凭证 POST /auth/login 预热，**禁错误凭证**——lockout 429 雪崩）、
  tenant-switcher.spec（GET /me/tenants + POST switch，真 Bearer 幂等）、
  user-list-page.spec（GET members）三处 beforeEach/mount 前预热。
- fix(ui): ToastService NG0205 防护——页面 fire-and-forget 回调（confirm
  subscribe 等）在宿主 injector 销毁后 resolve（测试 teardown / 迟到错误响应），
  MatSnackBar._createOverlay 对销毁 injector 抛 NG0205 → vitest 计 unhandled
  error，全绿也 EXIT=1（首航 run 47643958021 与本地复现在案）。open() try/catch
  静默放弃（toast 无处可挂即弃）。本地复现 13/13→修复后 32/32 EXIT=0。

### prod 部署链新建批（2026-12-06 人裁：angular X15 进 deploy 链）

- chore(deploy 链五件套)：Dockerfile（node:24-alpine builder `ng build` →
  nginx:alpine 静态容器 :80，无 gen:shared 前置——orval 生成物已提交 build
  自包含；无 VITE_* 烘焙——prod 后端地址=backend-config.ts prod 域名表常量，
  默认 nextjs）+ nginx.conf（SPA try_files fallback + 静态资源 immutable +
  index.html no-cache）+ `.github/workflows/ci.yml`（test job=L1-L4 对齐
  stack.json，L4 真链路 vue 同款基座：ephemeral PG saas_p2_test + nextjs
  sibling :5101 + migrate/seed shared scripts；deploy job=tag 触发，
  needs:test，双镜像 latest+tag）+ `deploy/saas-identity-platform-angular.sh`
  （host 5112 / saas-angular.xiangru.uk，cert 归一化 sed 先于 domain 通配
  ——2026-09-03 事故纪律；vhost 模板每次 master 重拉）+
  `deploy/nginx-vps.conf.example` + `deploy/setup-vps.sh`（sudoers nginx
  白名单 + deploy 用户自举）。GitHub Secrets 5 件首配（DOCKER×2/VPS×3，
  值与家族仓同源，printf '%s' 灌值纪律，DOCKER_PASSWORD 自 VPS docker
  config auths 解码）。前置件：nextjs 0f230b9 CORS 白名单补
  saas-angular origin（append_if_missing 初值 + origin 级 reconcile 两处）。

### 表格操作列对齐批（2026-12-06 人工反馈两连 + 居中裁定）

- fix(操作列对齐·居中裁定)：紧接右对齐修复后人工再裁「表头操作中间对齐」——
  六页 `{al,tl,ul,rl,ta,mt}-col-actions` th `text-align: right → center`，
  单元格内容仍右对齐（表头居中、数据右靠）。钉面六处翻转
  textAlign === "center" + it 标题改居中措辞。红证 2026-12-06T19:17
  6 failed | 70 passed（'right' ≠ 'center' 断言实录）；修复后 76/76 绿，
  全量门 L0-L5 exit 0。vue/react/nextjs 同位仍 text-right 未镜像——
  家族镜像待人裁（基准=nextjs text-right，本仓为人工点裁偏离）。

- fix(操作列对齐)：六列表页操作 th 的 `{al,tl,ul,rl,ta,mt}-col-actions` 类
  全部无样式定义（声明了类没写 CSS），th 左对齐而 td 右对齐——表头「操作」
  与列内容错位（人工截图箭头实锤）。六页组件样式补
  `.{xx}-col-actions { text-align: right; }` 与内容对位。vue/react/nextjs
  同位查证全部已 text-right（含 w-0），无需镜像。
- fix(user-list 行分隔线断线)：`.ul-actions` td 用 `display: flex;
justify-content: flex-end`——flex 令 cell 失 table-cell 盒模型不随行高
  伸展，行分隔线在操作列错位成断线（人工截图箭头实锤；tenant-list-page.ts
  同指纹在册正典注释）。根修=flex 三件套撤除改 `text-align: right` +
  `button + button margin-left`（tenant-list 同款正典形状）。
- 钉面：六 spec 各加「操作列表头右对齐」钉面（getComputedStyle(th).textAlign
  === "right"）；user-list 另加「操作列单元格保持 table-cell 盒模型」钉面
  （getComputedStyle(td).display === "table-cell"，钉根因不钉像素）。
- 红先：红证 2026-12-06T19:10 7 failed | 69 passed 实录（六文件真链路）；
  修复后 76/76 绿，全量门 L0-L5 exit 0。

### 页面单标题收口第二批·扩展 + 白屏根修（2026-12-06 人裁三连）

- refactor(tenant-list 复述双标题退役)：页头说明副标题「管理 SaaS 平台上的
  所有租户账号 · 已选中 …」（第一批豁免的职责说明类，本批人裁撤销）与卡片级
  「租户列表 (N)」(tl-card-title) 撤除——descriptionText/selectedKey computed
  取名链随之退役。
- refactor(app-list 卡片级标题退役)：「应用列表 (N)」(al-card-title) 撤除
  （页头 应用维护）——四仓同款第四处，2026-12-06 人裁扩 scope。
- refactor(顶栏 whoami 邮箱徽标退役)：whoami-badge（alice@acme.io）与登出侧
  UserMenu 身份展示重复；badge + whoamiQ/meService 取名链退役，邮箱身份只由
  UserMenu 承载。
- fix(index.html base href 白屏根修)：index.html 缺 `<base href="/">`——builder
  注入 styles.css/main.js 相对路径，深链路由（/tenants/:id/members）刷新时
  浏览器解析为 /tenants/:id/styles.css → 404 + text/html MIME 拒载 → 白屏
  （2026-12-06 用户实测截图实锤；根路由 / 不受影响故平时不暴露）。
  新增 src/index-html.spec.ts 盘面钉防回归。
- 红先：四 spec 6 failed | 33 passed（2026-12-06 14:27 实录：tenant-list 3 +
  whoami 1 + index 1 + app-list 1）；修复后 39/39 绿，全量门 L0-L5 exit 0
  （首轮 L4 一红为已知 global-setup TRUNCATE 竞态 flake，连跑两轮绿定性；
  Prettier L1 一轮 --write 修后绿）。angular 栈不在 phase_paths 映射不入红。
- 同步清单：vue / react / nextjs 三面同款（tenant-list 双标题 + app-list 第四处
  - 顶栏邮箱徽标）本批内接续镜像；nextjs 若无 whoami 徽标则以实物为准豁免。

### 卡片级复述标题退役批（2026-12-06 人裁，页面单标题收口第二批）

- refactor(三页卡片级 h2 退役)：user-list「租户成员列表 (共 N 人)」
  (data-testid=user-total) / role-list「角色列表 (N)」(.rl-card-title) /
  tenant-applications-list「租户应用列表 (N)」(.ta-card-title)——页头 h1
  （租户成员/租户角色/租户应用）已承载标题，卡片级复述是第二标题
  （2026-12-06 截图人工复核实锤：三页各有两个标题）。统计语义由
  工具行/分页行承载（user-list total() 信号保留，hasNext 消费）。
- test(钉面翻转)：user-list spec 「页头为租户成员…」→ 断言
  user-total 为 null + body 不含 租户成员列表（保留 不含 用户管理 +
  移除成员按钮断言）；ta spec 「卡片标题为 租户应用列表…」→
  .ta-card-title 为 null + body 不含 租户应用列表（保留 旧名双禁）；
  role-list spec 新增「无卡片级复述标题」钉面。
- 红先：3 failed | 25 passed（2026-12-06 14:05，三钉面全红在断言点；
  红跑一轮 unhandled rejection NG0205 MatSnackBar 竞态伪影，绿跑消失）；
  修复后三 spec 28/28 绿，全量门 L0-L5 exit 0。angular 栈不在
  phase_paths 映射不入红——映射补录仍挂账人裁。
- 同步清单：vue / react / nextjs 三页同款卡片级标题待镜像回放（另批本批内完成）。

### WDG 可直修批（2026-12-06，web-design-guidelines 审计五缺陷 TDD 修复）

- fix(role-list 空态)：`roles().length === 0` 时渲染 EmptyState
  「还没有角色 / 新建第一个角色以分配权限」——正源 nextjs roles/page.tsx:119
  本有，angular 缺失只渲染空表头（镜像缺口收敛）。
- fix(app-list 启停防连点)：`switchingId` signal in-flight 守卫 + 按钮
  `[disabled]`——请求进行中连点不重复发请求。**同款缺口在 nextjs
  admin/clients page.tsx:149/222 与 react/vue 侧未修**（正源不单方面改，
  同步清单报人裁）。
- fix(crud-dialog required 校验)：模板包 `<form (ngSubmit)>` + 提交钮
  `type="submit"` + 字段挂 `[required]`/`[name]`——原生约束校验拦空 required
  提交（弹窗不关、值不上抛、浏览器侧自动聚焦首错字段）。正源
  nextjs crud-dialog.tsx:178 本是原生 form 形状，angular 旧形状无校验。
  新增 `src/app/ui/crud-dialog.spec.ts`；jsdom 不模拟提交聚焦行为，
  activeElement 不锚（注记在 spec）。
- fix(行级键盘路径)：tenant-list 选区行与 role-menu-grant 授权行补
  `tabindex="0"` + `(keydown.enter)`/`(keydown.space)`（space preventDefault
  防滚动）；授权 checkbox 挂 `[attr.aria-label]=菜单名`（读屏不再裸报「复选框」）。
- fix(admin-users 搜索框可访问性)：`aria-label="搜索"` +
  `autocomplete="off"` + `spellcheck="false"` + `name="query"`。
- 红先：8 新用例红证实录（4 failed|31 passed + 4 failed|16 passed，2026-12-06
  13:54/13:55）；修复后六 spec 55/55 绿，全量门 L0-L5 exit 0（途中 L2
  prefer-const 一轮 --fix 级修正）。angular 栈不在 phase_paths 映射不入红
  ——映射补录仍挂账人裁。
- 同步清单（WDG 审计余量，另批人裁/回放）：nextjs/react/vue ①toggle
  防连点同款缺口 ②`lang="en"` 入口 html（界面中文）③列表筛选/分页/树展开
  态不入 URL ④`expireTime.slice(0,10)` 手写日期格式 ⑤入口缺 theme-color
  meta ⑥占位符不以 … 结尾。

### 页面单标题批（2026-12-06 人裁镜像，正源 nextjs e4ff544）

- refactor(三页租户上下文复述副标题退役)：role-list / user-list /
  tenant-applications-list 三页 `app-page-header` 的
  `[descriptionText]="tenantLabel() + ' 的…'"`（角色矩阵/所有成员/应用订阅）
  撤除；AdminTenantsService import + inject + tenantQ + tenantLabel computed
  取名链随之整链退役（顶栏租户切换器已承载该信息；service 生成物本体保留）。
  范围裁定与正源同：职责说明类（tenants 页·已选中）与实体上下文类
  （确认弹窗 description、授权页角色名）保留。红先：三 spec 各加
  「页面单标题」钉面（红证 3 failed | 23 passed 实录；angular 栈不在
  phase_paths 映射不入红——映射补录仍挂账人裁）；修复后 26/26 绿，
  全量门 L0-L5 exit 0（途中 user-list spec Prettier L1 红一轮，--write 修后绿）。

### 操作列 td display:flex 台阶修复批（2026-12-06）

- fix(五页操作列 td 盒模型)：`.tl/al/mt/ta/rl-actions` 在 `<td>` 上设 `display:flex`
  ——td 失 table-cell 盒模型不随行高伸展（同行他列 52px、操作列 40px，bottom 差 12px），
  行分隔线在操作列错位成台阶（2026-12-06 手测 DPR1.25 Windows 125% 缩放实锤，
  Playwright 探针逐 cell 几何取证）。五页同修：td 改 `text-align: right` +
  相邻按钮 `margin-left: 0.25rem`（react 正源=TableCell text-right space-x-1，无 flex）。
  波及面=tenant-list / app-list / menu-tree / tenant-applications-list / role-list；
  admin-users、tenant-members 无操作列不涉。
- test(tenant-list-page.spec.ts)：新增钉面「行内单元格保持 table-cell 盒模型」——
  首行全部 td computed display === 'table-cell'（红证 2026-12-06T12:22，
  expected 'flex' to be 'table-cell' 实录；修复后 13/13 绿，全量门 L0-L5 exit 0）。
  途中指纹：gate L4 与单文件 ng test 连跑会撞 global-setup TRUNCATE 重灌竞态
  （flake 一例实录，隔离复跑全绿定性）；ng test 裸跑必须显式 export
  DATABASE_URL=saas_test（禁兜底 fail-fast 设计如此；5101 须同形状 nextjs）。
- chore(angular.json)：补 serve target（`@angular/build:dev-server`，5112，dev=
  build:development）——骨架缺口，手测批实证 `ng serve` 无 target 即
  "Cannot determine project or target"；mold 模板同缺口挂账待人裁（saas/lab 两仓）。
- 同步清单：react/vue/nextjs 待查（各栈表格实现不同，td display:flex 形状是否
  存在需逐仓 grep；react 正源已确认无 flex）。

### role-menu-grant dirty 守卫批（2026-12-06）

- fix(role-menu-grant 覆盖式初始化 2026-12-06 人裁 bug 修复家族形回放)：页面侧
  dirty signal 守卫——用户勾选/清空后 grant 数据（重）到达不再冲掉编辑
  （react c8d9ed7 / nextjs 88dc3f4 / vue 363bbe6 同款；本仓暴露面=保存后
  invalidateQueries/refetch 的数据重到达）。红先：role-menu-grant-page.spec.ts
  新钉面用例「清空后 grant 数据重到达不冲掉用户清空」——invalidateQueries 驱动
  真链路 refetch 确定性重到达，旧 effect 计数冲回 N（L4 红证 2026-12-06T10:52，
  311 行断言实录）；修复后全量门 L0-L5 exit 0。
  流程注记：angular 栈不在 suite phase_paths 映射表（fail-safe 放行）——写 spec
  未自动入红、红证未落 red.json、`--to green` 拒绝（无红区可出）；映射补录另批人裁。

### 终审清偿批（2026-12-05）

- fix(终审清偿 2026-12-05)：①user-list-page.ts 搜索 debounceTime 300→200（对齐 react）；②`src/app/lib/status.ts` 补 tenant 两态半边正本（ADR-0057 严格两态：非 1 即 suspended，vue 同款；当前无消费路由，作正本锚位）；③admin-users 行查询 document 级→`fixture.nativeElement` 作用域（上代 fixture 销毁与新代渲染竞态，两代行同数「启用 4→8」；TestHost=router-outlet，页面 DOM 在 fixture 内）；④admin-users 徽章用例「启用 ≥4」弱断言收紧为种子行精确计数。⑤mobile 字段缺口注记（契约 TenantMemberUserView 无 mobile，PATCH undefined 被 JSON 剥除——契约缺口非镜像遗漏，注释在 user-list-page.ts）。
- fix(种子行计数假红根修 2026-12-05)：④落地后仍两连红（启用 8=4+4）——根因轮内数据：user-list spec 自建 fixture 用户（detail-/edit-/rm-/susp-*，POST /members 直建 sys_user），afterEach 只删 tenant_member，**契约无 DELETE /admin/users** → sys_user 轮内删不掉；vitest 文件序随体量浮动，admin-users 排 user-list 之后即红。徽章计数改种子行锚（SEED.users 逐行），全表计数退役；头注同步。直跑五连 + gate 八连绿收官。
- chore(诊断批 2026-临时)：gate.json 输出 4000 字封顶（gate.py:676 `out[:4000]`）吃掉失败详情——诊断期临时给 vitest.bridge.config.ts 挂 JSON reporter 取证，结论后已撤。挂账：gate.json 封顶提额（suite scripts 人裁）；gate 通道 23-26s 中途死 4 实录（直跑同期 5 连绿）修后 8 连绿未复现，挂账观察。
- 备注：admin-users spec 双 waitUserRows() 调用随手并一次。

### Added

- REQ-2026-038 镜像批 angular 回放（正源 nextjs 05dae4e，适配参照 react 425c06d；react 批挂账「vue/angular 同款回放另批」的落地批）：
  - T1（f8169c3）添加成员改搜索选人直建（复用 user-list-page 搜索选人弹层，去掉密码/状态字段）；成员两态徽章默认文案「启用」（smallint 0/1/2 未知值兜底启用）。
  - T2（9989439 + 3c465d5）平台用户管理页 `/admin/users`（M01.F05.I01 只读 + 搜索选人挂租户）+ 侧边栏「用户管理」分组；tree_change mirror 免批两段提案 --apply（令牌 b44e70c877cf13e0 / 6b78b152a39ae8e4，均焚）。
  - T3（b92c97e）顶栏 UserMenu（登出）+ AppSwitcher 接线；页面内独立登出按钮退役，logout data-fn 迁移 M01.F04.I06→M01.F04.I03（T5 批锚位重排随 T5 落）。
  - T4（0a144bd）面包屑改菜单级公共标签 PATH_SEGMENT_LABELS（admin 裸段镜像 as-is，人裁遗留见下）。
  - T5（f2420f5）批 11/13/21/24 文案与收敛：lib/status.ts sysUserStatusFromSmallint 正典锚；crud-dialog 增 password/disabled 字段型；ui/tree-table.ts（buildTree/treeOptionLabel U+3000 缩进/parentMenuOptions）公共工具，menu-tree 与 role-menu-grant 私有树构造退役；selection `key?` 字段；租户维护/租户应用/租户角色/应用维护/菜单树五页文案逐字镜像（批 21 应用弹窗幻影字段 一方应用/图标/排序 剔除）；role-menu-grant 按批 14/19/20/15 全重写（单应用数据源+树形勾选+save() 唯一 toast）。
  - 前置（8f3e3a5）：orval 生成物刷新（admin-users 服务组 + CreateSysUserRequest.password 可选）。
- 全量测试 19 文件 119/119 全绿（真链 jsdom 直连 nextjs :5101）；gate L0-L5 exit 0；trace.json 重生成（119 tests/0 fns/0 inert）。

### 人裁遗留（镜像 as-is，未修）

- 面包屑 admin 裸段（nextjs 同款形态，回放不裁）。
- 添加成员按钮 data-fn 挂 M01.F04.I03 错锚（react 同款，归位另批）。
- role-menu-grant grantQ/save 的 `{ clientId: "" }` 空参形状（nextjs/react 同款）。
- 额外挂账（终审批新录）：user-list fixture 用户的 sys_user 残留——跨轮由 globalSetup TRUNCATE 自愈，轮内对 /admin/users 可见；候选=家族级 PG sweep（CT 仓 cleanup-user-rows.ts 同族，正则须扩 detail-/edit-/rm-/susp- 前缀）或 shared 加清扫脚本（shared 变更走人批）。

### 兄弟仓同步清单

- saas-identity-platform-vue：同款回放（同批在跑，另行提交）。
- saas-identity-platform-react / nextjs：本批正源与参照，无反向同步。

### Changed

- chore(rename): 系统显示名统一（suite 全家族批）——「实验室管理系统」→「建筑工程实验室管理系统」；「身份平台」名称位（标题/品牌/包描述/UI 标签）→「SaaS 多租户多应用身份平台」，行文短称保留。同批兄弟仓同节奏提交。
