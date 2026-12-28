// 界面语言切换器（六语）— 登录页专用（2026-12-26 多语言镜像波）。
// 正典镜像 saas-nextjs src/components/app/language-switcher.tsx。选择即写
// localStorage + cookie，并随 SSO 回跳以 ?locale=<code> 传给 RP。
import { ChangeDetectionStrategy, Component, computed } from "@angular/core";
import { MatButtonModule } from "@angular/material/button";
import { MatIconModule } from "@angular/material/icon";
import { MatMenuModule } from "@angular/material/menu";
import {
  LANGUAGE_NAMES,
  LOCALES,
  localeSignal,
  setLocale,
  t,
  type Locale,
} from "../../i18n";

@Component({
  selector: "app-language-switcher",
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MatButtonModule, MatMenuModule, MatIconModule],
  template: `
    <div class="wrap" data-testid="language-switcher">
      <button
        mat-stroked-button
        [matMenuTriggerFor]="menu"
        class="trigger"
        [attr.aria-label]="t('language.switch')"
      >
        <mat-icon class="icon">language</mat-icon>
        <span class="label">{{ names[locale()] }}</span>
        <mat-icon class="icon small">expand_more</mat-icon>
      </button>
      <mat-menu #menu="matMenu" xPosition="before" panelClass="language-menu-panel">
        <div class="menu-label">{{ t("language.switch") }}</div>
        @for (code of locales; track code) {
          <button
            mat-menu-item
            (click)="pick(code)"
            [attr.data-testid]="'language-option-' + code"
          >
            <span class="name">{{ names[code] }}</span>
            @if (locale() === code) {
              <mat-icon class="check">check</mat-icon>
            }
          </button>
        }
      </mat-menu>
    </div>
  `,
  styles: [
    `
      .wrap {
        width: 100%;
        font-size: 0.75rem;
      }
      .trigger {
        width: 100%;
        min-width: 0;
        justify-content: flex-start;
        gap: 0.375rem;
      }
      .label {
        min-width: 0;
        flex: 1;
        text-align: left;
        font-weight: 500;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
      }
      .icon.small {
        transform: scale(0.75);
        opacity: 0.55;
      }
      .menu-label {
        padding: 0.5rem 1rem;
        font-size: 0.75rem;
        opacity: 0.6;
      }
      .name {
        flex: 1;
      }
      .check {
        transform: scale(0.8);
      }
    `,
  ],
})
export class LanguageSwitcher {
  readonly names = LANGUAGE_NAMES;
  readonly locales = LOCALES;
  readonly t = t;
  private readonly current = localeSignal();
  readonly locale = computed(() => this.current());

  pick(code: Locale): void {
    setLocale(code);
  }
}
