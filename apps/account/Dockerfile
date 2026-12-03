# Integrata account service. Build from the repository root: docker build -f apps/account/Dockerfile .
FROM node:22-slim AS build
WORKDIR /repo
COPY packages/server-kit packages/server-kit
COPY packages/ui packages/ui
COPY apps/account/package.json apps/account/package-lock.json apps/account/.npmrc apps/account/
WORKDIR /repo/apps/account
RUN npm ci
COPY apps/account .
RUN npm run build && npm prune --omit=dev

FROM node:22-slim
ENV NODE_ENV=production PORT=8080
WORKDIR /repo/apps/account
COPY --from=build /repo/apps/account/package.json ./
COPY --from=build /repo/apps/account/node_modules ./node_modules
COPY --from=build /repo/apps/account/server/dist ./server/dist
COPY --from=build /repo/apps/account/web/dist ./web/dist
COPY --from=build /repo/apps/account/drizzle ./drizzle
USER node
EXPOSE 8080
CMD ["node", "server/dist/main.js"]
