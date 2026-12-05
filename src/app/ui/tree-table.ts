// 树表格公共工具（REQ-2026-038 T5 镜像 react src/components/app/tree-table.tsx）。
// angular 侧只移植纯工具三件——buildTree / treeOptionLabel / parentMenuOptions；
// 渲染面走 mat-table（TreeTable 组件是 react 特定物，不移植），菜单页与角色授权页
// 是消费方（批 22/24 收敛：父菜单下拉拼装不再三处各持一份）。

export interface TreeNodeLike {
  id: string;
  parentId?: string | null;
  sortOrder?: number;
}

/**
 * 把扁平列表（带 parentId）构造成带 children 的树（按 sortOrder 同级稳定排序，
 * 同值按 id 字典序兜底；null/undefined sortOrder 视作 0）。不改动入参。
 */
export function buildTree<T extends TreeNodeLike>(
  flat: T[],
): Array<T & { children: T[] }> {
  const safe = flat.map((m) => ({ ...m })) as Array<T & { children: T[] }>;
  const map = new Map<string, T & { children: T[] }>();
  safe.forEach((m) => {
    m.children = [];
    map.set(m.id, m);
  });
  const roots: Array<T & { children: T[] }> = [];
  safe.forEach((m) => {
    if (m.parentId && map.has(m.parentId)) {
      map.get(m.parentId)!.children.push(m);
    } else {
      roots.push(m);
    }
  });
  function sortRec(nodes: Array<T & { children: T[] }>): void {
    nodes.sort(
      (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0) || a.id.localeCompare(b.id),
    );
    for (const n of nodes) {
      if (n.children.length) sortRec(n.children as Array<T & { children: T[] }>);
    }
  }
  sortRec(roots);
  return roots;
}

/** 批 22（2026-11-07 人工测试反馈）：父菜单下拉树形选项文案——全角空格缩进 + └─ 引导。
 * 用全角空格（U+3000）因为普通空格会被 HTML 折叠，缩进看不见 = 平铺（事故现场）。 */
export function treeOptionLabel(m: {
  depth: number;
  title?: string;
  path?: string;
  id: string;
}): string {
  const name = m.title ?? m.path ?? m.id;
  return m.depth <= 0 ? name : `${"　".repeat(m.depth)}└─ ${name}`;
}

/** 批 24 simplify：父菜单下拉完整选项数组——顶级占位（无，顶级）+ 树形缩进项。
 * 菜单页三处（新建/编辑/移动）此前各拼一份同形数组 + 各自 exclude 过滤，收敛至此。
 * rows 须是「带 depth 的扁平视图」（全展开，无视 expand/collapse 状态）。 */
export function parentMenuOptions(
  rows: Array<{ id: string; depth: number; title?: string; path?: string }>,
  excludeId?: string,
): Array<{ value: string; label: string }> {
  return [
    { value: "", label: "（无，顶级）" },
    ...rows
      .filter((m) => m.id !== excludeId)
      .map((m) => ({ value: m.id, label: treeOptionLabel(m) })),
  ];
}
