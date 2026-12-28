import {
  ApplicationConfig,
  provideAppInitializer,
  provideZonelessChangeDetection,
} from "@angular/core";
import { provideHttpClient, withInterceptors } from "@angular/common/http";
import { provideRouter } from "@angular/router";
import { provideTanStackQuery, QueryClient } from "@tanstack/angular-query";
import { provideAnimationsAsync } from "@angular/platform-browser/animations/async";

import { routes } from "./app.routes";
import {
  apiBaseUrlInterceptor,
  authInterceptor,
  unauthorizedInterceptor,
} from "../api/interceptors";
import { initLocale } from "../i18n";

export const appConfig: ApplicationConfig = {
  providers: [
    // 启动即恢复持久化语言（直刷新内页不经过登录页也能保持所选语言）
    provideAppInitializer(() => {
      initLocale();
    }),
    provideZonelessChangeDetection(),
    provideRouter(routes),
    // 顺序：baseUrl 前缀 → Bearer → 401 处理（同 react axios 拦截器链语义）
    provideHttpClient(
      withInterceptors([apiBaseUrlInterceptor, authInterceptor, unauthorizedInterceptor]),
    ),
    provideTanStackQuery(() => new QueryClient()),
    provideAnimationsAsync(),
  ],
};
