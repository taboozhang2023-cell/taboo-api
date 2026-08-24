FROM node:22-slim AS build

RUN corepack enable
WORKDIR /app

# 先复制清单安装依赖
COPY package.json pnpm-workspace.yaml ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/
COPY apps/admin/package.json apps/admin/
RUN pnpm install

# 构建前端
COPY packages/shared packages/shared
COPY apps/admin apps/admin
RUN pnpm --filter @taboo/admin build

# 运行阶段
FROM node:22-slim AS runtime

RUN corepack enable
WORKDIR /app

COPY package.json pnpm-workspace.yaml ./
COPY packages/shared/package.json packages/shared/
COPY apps/server/package.json apps/server/
RUN pnpm install --prod --filter @taboo/server... || pnpm install --filter @taboo/server...

COPY packages/shared packages/shared
COPY apps/server apps/server
COPY --from=build /app/apps/admin/dist apps/admin/dist

ENV NODE_ENV=production
ENV HOST=0.0.0.0
ENV PORT=1337
# 生产镜像默认不注入演示数据（需要时在 compose/env 里显式开启）
ENV SEED_EXAMPLES=false
ENV SEED_BLOG=false

EXPOSE 1337
CMD ["pnpm", "--filter", "@taboo/server", "start"]
