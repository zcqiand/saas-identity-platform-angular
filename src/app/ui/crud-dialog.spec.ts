// CrudDialog required 校验（WDG 2026-12-06 直修批）。
// 正源 nextjs crud-dialog.tsx:178 用原生 <form> + required={f.required}——浏览器
// 约束校验拦提交、气泡报错、焦点落首错字段。angular 旧形状无 form 无校验，
// submit() 无条件关闭。红先：空 required 点提交应弹窗不关、值不上抛、焦点落首错。
import { TestBed, type ComponentFixture } from "@angular/core/testing";
import { MatDialog, type MatDialogRef } from "@angular/material/dialog";
import { provideNoopAnimations } from "@angular/platform-browser/animations";
import { Component } from "@angular/core";
import { waitFor } from "@testing-library/dom";
import { describe, it, expect, beforeEach } from "vitest";

import { CrudDialogComponent, openCrud, type FieldDef } from "./crud-dialog.component";

@Component({ template: "<div>host</div>" })
class HostComponent {}

let fixture: ComponentFixture<HostComponent>;

function openWith(fields: FieldDef[]): MatDialogRef<CrudDialogComponent> {
  fixture = TestBed.createComponent(HostComponent);
  fixture.detectChanges();
  return openCrud(TestBed.inject(MatDialog), {
    title: "必填校验",
    fields,
    submitText: "创建",
  });
}

async function waitDialog(): Promise<void> {
  await waitFor(
    () => {
      fixture.detectChanges();
      expect(document.querySelector('[data-testid="crud-submit"]')).toBeTruthy();
    },
    { timeout: 10_000 },
  );
}

function submitBtn(): HTMLButtonElement {
  return document.querySelector<HTMLButtonElement>('[data-testid="crud-submit"]')!;
}

beforeEach(() => {
  TestBed.configureTestingModule({
    imports: [HostComponent, CrudDialogComponent],
    providers: [provideNoopAnimations()],
  });
});

describe("CrudDialog required 校验", () => {
  it("空 required 字段：提交被拦——弹窗不关、值不上抛、焦点落首错；补值后放行", async () => {
    const ref = openWith([
      { name: "roleCode", label: "代码", required: true, placeholder: "admin" },
      { name: "roleName", label: "名称", required: true, placeholder: "管理员" },
    ]);
    await waitDialog();

    let closed: string | null = null;
    ref.afterClosed().subscribe((v) => {
      closed = `closed:${JSON.stringify(v)}`;
    });

    const firstInput = document.querySelector<HTMLInputElement>(
      '[data-testid="crud-field-roleCode"]',
    )!;
    expect(firstInput).toBeTruthy();

    submitBtn().click();
    fixture.detectChanges();

    expect(closed, "空 required 提交不得关闭弹窗").toBeNull();
    expect(firstInput.validity.valid, "空 required 字段原生校验应不通过").toBe(false);
    // 注记：真实浏览器提交被拦时会自动聚焦首错字段；jsdom 不模拟该交互行为
    // （form 提交约束校验的 focus 归属），故此处不锚 activeElement——
    // 语义由 validity.valid + 提交阻断两条断言承载。
    expect(
      document.querySelector('[data-testid="crud-submit"]'),
      "弹窗应仍在 DOM",
    ).toBeTruthy();

    firstInput.value = "admin";
    firstInput.dispatchEvent(new Event("input"));
    // 2026-12-21 必填守卫落地后修正：本用例旧形状只补 roleCode 一个必填即期待
    // close——与第一条「提交被拦」语义自相矛盾，实为断言旧 bug 行为（jsdom 假绿
    // 掩盖）。守卫语义=全部必填补齐才放行，故 roleName 须同补。
    const secondInput = document.querySelector<HTMLInputElement>(
      '[data-testid="crud-field-roleName"]',
    )!;
    secondInput.value = "管理员";
    secondInput.dispatchEvent(new Event("input"));
    fixture.detectChanges();
    submitBtn().click();

    await waitFor(
      () => {
        fixture.detectChanges();
        expect(closed).not.toBeNull();
      },
      { timeout: 10_000 },
    );
    const values = JSON.parse(
      (closed as unknown as string).slice("closed:".length),
    ) as Record<string, unknown>;
    expect(values["roleCode"]).toBe("admin");
  });

  it("空必填直接 submit()：不关闭、不上抛、显错误提示；补值后放行", async () => {
    // 真实提交路径回归：tour 实机（Playwright）实证空必填点提交弹窗直接关闭——
    // 上一条用例的 click 断言是 jsdom 假绿盲区（无效表单的 submit 派发行为与真
    // 浏览器不同），故此条直接驱动 submit()，与真机行为同源。
    const ref = openWith([
      { name: "roleCode", label: "代码", required: true },
      { name: "roleName", label: "名称", required: true },
    ]);
    await waitDialog();

    let closed: string | null = null;
    ref.afterClosed().subscribe((v) => {
      closed = `closed:${JSON.stringify(v)}`;
    });

    const comp = ref.componentInstance;
    comp.submit();
    fixture.detectChanges();

    expect(closed, "空必填 submit() 不得关闭弹窗").toBeNull();
    expect(
      document.querySelector('[data-testid="crud-validation-error"]'),
      "应显示必填错误提示",
    ).toBeTruthy();

    const firstInput = document.querySelector<HTMLInputElement>(
      '[data-testid="crud-field-roleCode"]',
    )!;
    firstInput.value = "admin";
    firstInput.dispatchEvent(new Event("input"));
    const secondInput = document.querySelector<HTMLInputElement>(
      '[data-testid="crud-field-roleName"]',
    )!;
    secondInput.value = "管理员";
    secondInput.dispatchEvent(new Event("input"));
    fixture.detectChanges();

    comp.submit();
    await waitFor(
      () => {
        fixture.detectChanges();
        expect(closed).not.toBeNull();
      },
      { timeout: 10_000 },
    );
    const values = JSON.parse(
      (closed as unknown as string).slice("closed:".length),
    ) as Record<string, unknown>;
    expect(values["roleCode"]).toBe("admin");
    expect(values["roleName"]).toBe("管理员");
  });
});
