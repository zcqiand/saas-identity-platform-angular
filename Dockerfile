# ===== saas-identity-platform-angular — Angular SPA production image =====
# Multi-stage: build with node:24-alpine, serve with nginx:alpine.
# 容器内监听 :80;VPS nginx 反代到 host 5112 (saas-angular.xiangru.uk, saas 家族
# X15 槽,ADR-0018 SPA partial 双层)。
#
# 与 vue/react Dockerfile 的差异:
#   - angular 无 gen:shared prebuild(orval 生成物已提交进 src/api/endpoints),
#     不需要 clone shared sibling,build 自包含
#   - 无 VITE_* 构建期烘焙:prod 后端地址=backend-config.ts prod 域名表常量
#     (IS_PROD_BUILD=isDevMode() 取反,ng build 默认 configuration=production),
#     默认后端=nextjs(saas-nextjs.xiangru.uk),运行时切换器 localStorage 覆盖

# ---------- Stage 1: builder ----------
FROM node:24-alpine AS builder
WORKDIR /app

# 硬约束:npm 依赖一律走 npmmirror (suite root CLAUDE.md §2)
RUN npm config set registry https://registry.npmmirror.com

COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

COPY . .
RUN npm run build

# ---------- Stage 2: runtime ----------
FROM nginx:alpine AS runtime

COPY --from=builder /app/dist/saas-identity-platform-angular/browser /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1/ >/dev/null || exit 1

CMD ["nginx", "-g", "daemon off;"]
