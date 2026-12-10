# syntax=docker/dockerfile:1
FROM node:22-alpine AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27-alpine

# nginx listens on $PORT so the same image works locally (80) and on Render (10000).
ENV PORT=80
# Upstream for /api, split so the scheme and host can come from different
# sources. Render's `fromService` provides a bare hostname (no scheme), while
# Docker Compose uses plain HTTP on the internal network.
#   local:  BACKEND_SCHEME=http BACKEND_HOST=backend:8000
#   Render: BACKEND_SCHEME=https BACKEND_HOST=<api-service-host>
ENV BACKEND_SCHEME=http
ENV BACKEND_HOST=backend:8000

# Rendered to /etc/nginx/conf.d/default.conf by the official nginx entrypoint.
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:${PORT}/" >/dev/null 2>&1 || exit 1
