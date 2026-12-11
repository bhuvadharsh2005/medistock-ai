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
# Upstream for /api as a single "host:port" value (matches nginx.conf.template
# and render.yaml's BACKEND_HOSTPORT). Render's `fromService` overwrites this
# with the API's private-network address (e.g. medistock-api:10000); the
# default below is used by Docker Compose on the internal network.
#   local:  BACKEND_SCHEME=http BACKEND_HOSTPORT=backend:8000
#   Render: BACKEND_SCHEME=http BACKEND_HOSTPORT=<api-host>:<port>
ENV BACKEND_SCHEME=http
ENV BACKEND_HOSTPORT=backend:8000

# Rendered to /etc/nginx/conf.d/default.conf by the official nginx entrypoint.
COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget -qO- "http://127.0.0.1:${PORT}/" >/dev/null 2>&1 || exit 1
