# Base stage for building the static files
FROM node:26-alpine AS base
WORKDIR /app

# Install pnpm
# corepack is no longer bundled with Node 25+; install it, then it honors package.json "packageManager"
RUN npm install -g corepack@0.36.0 && corepack enable

COPY package.json pnpm-lock.yaml ./
RUN pnpm install --frozen-lockfile

COPY . .
RUN pnpm run build

# Runtime stage for serving the application
FROM nginx:mainline-alpine-slim AS runtime
COPY --from=base /app/dist /usr/share/nginx/html
EXPOSE 80
