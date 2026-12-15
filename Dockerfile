# Castle Strike ranked arena: the built site and /api/arena in one process.
# See "Hosting the ranked arena" in README.md. Run exactly one machine: lobbies and matches live in memory.
FROM node:22-slim AS build
WORKDIR /app
COPY package.json ./
RUN npm install --ignore-scripts --no-audit --no-fund
COPY . .
RUN npm run build:site

FROM node:22-slim
WORKDIR /app
ENV NODE_ENV=production HOST=0.0.0.0 PORT=8080 ARENA_FILE=/data/arena.json
COPY package.json ./
COPY scripts ./scripts
COPY games/castlestrike/src ./games/castlestrike/src
COPY games/castlestrike/skirmish ./games/castlestrike/skirmish
COPY --from=build /app/dist/site ./dist/site
EXPOSE 8080
CMD ["node", "scripts/serve.mjs", "--site"]
