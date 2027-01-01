FROM oven/bun:1 AS deps
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM node:22-slim
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npx vite build
ENV NODE_ENV=production PORT=3000
EXPOSE 3000
CMD ["node_modules/.bin/tsx", "server.ts"]
