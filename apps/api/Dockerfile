# Build from the repo root: docker build -f apps/api/Dockerfile .
FROM node:22-alpine AS base
RUN corepack enable
WORKDIR /repo

FROM base AS build
COPY pnpm-lock.yaml pnpm-workspace.yaml package.json ./
COPY packages/shared/package.json packages/shared/
COPY apps/api/package.json apps/api/
RUN pnpm install --frozen-lockfile --filter @store/api...
COPY packages/shared packages/shared
COPY apps/api apps/api
RUN pnpm --filter @store/shared build && DATABASE_URL=postgresql://x pnpm --filter @store/api build
RUN pnpm deploy --filter @store/api --prod /out && cp -r apps/api/dist apps/api/prisma apps/api/prisma.config.ts /out/

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /out .
EXPOSE 4000
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/main.js"]
