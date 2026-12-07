// Toast — sonner → MatSnackBar 等价物（REQ-2026-029 T-2）。
// react 页面里 toast.success/toast.error 的唯一落点；禁止各页自开 MatSnackBar。
import { Injectable, inject } from "@angular/core";
import { MatSnackBar, MatSnackBarConfig } from "@angular/material/snack-bar";

const BASE: MatSnackBarConfig = { duration: 4000 };

@Injectable({ providedIn: "root" })
export class ToastService {
  private readonly sb = inject(MatSnackBar);

  success(message: string): void {
    this.open(message, "toast-success");
  }

  error(message: string): void {
    this.open(message, "toast-error");
  }

  /** NG0205 防护（2026-12-07 首航红根修之二）：页面 fire-and-forget 回调
   * （confirm subscribe 等）可能在宿主 injector 销毁后才 resolve（测试
   * teardown / 迟到错误响应）——此时弹 toast 已无处可挂，静默放弃即可；
   * 不防护会让 vitest 计 unhandled error（全绿也 EXIT=1，首航 run
   * 47643958021 与本地复现在案）。 */
  private open(message: string, panelClass: string): void {
    try {
      this.sb.open(message, "关闭", { ...BASE, panelClass });
    } catch {
      /* injector 已销毁——toast 放弃 */
    }
  }
}
