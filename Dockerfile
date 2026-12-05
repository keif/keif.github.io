# Toolchain stage: Node + the pnpm version pinned in package.json "packageManager".
# Also used by docker-compose.yml as the dev image, so containers start without
# downloading corepack or pnpm.
FROM node:26-alpine AS toolchain
WORKDIR /app

# corepack is no longer bundled with Node 25+; install it, then fetch pnpm into the image
ENV COREPACK_ENABLE_DOWNLOAD_PROMPT=0
RUN npm install -g corepack@0.36.0 && corepack enable
COPY package.json ./
RUN corepack install

# Base stage for building the static files
FROM toolchain AS base
COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

# Runtime stage for serving the application
FROM nginx:mainline-alpine-slim AS runtime
COPY --from=base /app/dist /usr/share/nginx/html
EXPOSE 80
