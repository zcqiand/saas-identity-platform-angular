// tree-table 公共工具钉面（REQ-2026-038 T5 批 22/24 镜像 react tree-table.tsx）：
// buildTree（parentId 构树 + sortOrder 同级稳定排序）/ treeOptionLabel（全角空格
// U+3000 缩进 + └─ 引导）/ parentMenuOptions（（无，顶级）占位居首 + excludeId）。
// angular 侧只移植纯工具（渲染走 mat-table），TreeTable 组件不移植。
import { describe, it, expect } from "vitest";

import { buildTree, treeOptionLabel, parentMenuOptions } from "./tree-table";

interface Row {
  id: string;
  parentId?: string | null;
  sortOrder?: number;
  title?: string;
  path?: string;
}

describe("buildTree", () => {
  it("按 parentId 构树：孤儿/缺父归根，子挂父", () => {
    const flat: Row[] = [
      { id: "a" },
      { id: "a1", parentId: "a" },
      { id: "orphan", parentId: "ghost" },
      { id: "a2", parentId: "a" },
    ];
    const tree = buildTree(flat);
    expect(tree.map((n) => n.id).sort()).toEqual(["a", "orphan"]);
    expect(tree.find((n) => n.id === "a")!.children.map((c) => c.id)).toEqual([
      "a1",
      "a2",
    ]);
  });

  it("同级按 sortOrder 稳定排序（null 视作 0，同值按 id 字典序）", () => {
    const flat: Row[] = [
      { id: "b", sortOrder: 2 },
      { id: "a", sortOrder: 2 },
      { id: "c", sortOrder: 1 },
      { id: "d" },
    ];
    // d 无 sortOrder 视作 0 → 排最前；a/b 同值按 id 字典序
    expect(buildTree(flat).map((n) => n.id)).toEqual(["d", "c", "a", "b"]);
  });

  it("不改动入参（safe copy）", () => {
    const flat: Row[] = [{ id: "p" }, { id: "c", parentId: "p" }];
    buildTree(flat);
    expect((flat[1] as Row & { children?: unknown }).children).toBeUndefined();
  });
});

describe("treeOptionLabel（批 22：全角空格缩进，普通空格会被 HTML 折叠）", () => {
  it("depth 0 无缩进；name 取 title → path → id 兜底链", () => {
    expect(treeOptionLabel({ depth: 0, title: "接样管理", id: "m1" })).toBe("接样管理");
    expect(treeOptionLabel({ depth: 0, path: "receipts", id: "m1" })).toBe("receipts");
    expect(treeOptionLabel({ depth: 0, id: "m1" })).toBe("m1");
  });

  it("depth>0 用全角空格 U+3000 缩进 + └─ 引导", () => {
    const label = treeOptionLabel({ depth: 2, title: "子菜单", id: "m2" });
    expect(label).toBe("　　└─ 子菜单");
    expect(label).not.toMatch(/^ {2}/); // 普通空格折叠事故防线
  });
});

describe("parentMenuOptions（批 24：父菜单下拉唯一正本）", () => {
  const rows = [
    { id: "a", depth: 0, title: "顶级", path: "top" },
    { id: "b", depth: 1, title: "子级", path: "child" },
  ];

  it("首项恒为（无，顶级）占位 value=''", () => {
    const opts = parentMenuOptions(rows);
    expect(opts[0]).toEqual({ value: "", label: "（无，顶级）" });
    expect(opts).toHaveLength(3);
  });

  it("excludeId 排除自身（防把自己挂成自己的父级）", () => {
    const opts = parentMenuOptions(rows, "a");
    expect(opts.map((o) => o.value)).not.toContain("a");
    expect(opts.map((o) => o.value)).toEqual(["", "b"]);
  });

  it("选项 label 走 treeOptionLabel（U+3000 缩进）", () => {
    expect(parentMenuOptions(rows)[2]!.label).toBe("　└─ 子级");
  });
});
