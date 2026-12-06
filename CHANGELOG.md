# CHANGELOG

格式参照 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。

## [Unreleased]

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
