# Build the static bundle, then serve it from nginx. The Node stage never ships:
# the runtime image is nginx plus ~70 KB of HTML/JS/CSS.
# Built on the machine's own platform, since the output is static files: an arm64 Mac need not emulate amd64.
FROM --platform=$BUILDPLATFORM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN --mount=type=cache,target=/root/.npm npm ci
COPY . .
# Stamped into the page by vite.config.ts; ops/release.sh passes them
ARG APP_VERSION=dev
ARG APP_REVISION=
RUN npm run build

FROM nginx:1.30.9-alpine@sha256:83cc137be6094da4a311e2882a048eb15d463ff06250f4c05dd611d27468bdce
# The nginx image lags behind Alpine's security fixes (brotli, curl, expat were
# fixed upstream but not yet in the tag), so take them at build time
# Changes daily (set by infra/bin/release) so the layer below is never served stale from cache
ARG APK_REFRESH
RUN apk upgrade --no-cache
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
# Every probe starts a process in the container: at 30 s they were nearly all the CPU time the idle app used.
# While it starts, every 2 s, so a deploy sees it ready at once
HEALTHCHECK --interval=2m --timeout=5s --start-period=60s --start-interval=2s \
  CMD wget -q --spider http://127.0.0.1/ || exit 1
