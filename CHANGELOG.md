# CHANGELOG

格式参照 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)。

## [Unreleased]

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


### 兄弟仓同步清单

- saas-identity-platform-vue：同款回放（同批在跑，另行提交）。
- saas-identity-platform-react / nextjs：本批正源与参照，无反向同步。

### Changed

- chore(rename): 系统显示名统一（suite 全家族批）——「实验室管理系统」→「建筑工程实验室管理系统」；「身份平台」名称位（标题/品牌/包描述/UI 标签）→「SaaS 多租户多应用身份平台」，行文短称保留。同批兄弟仓同节奏提交。
