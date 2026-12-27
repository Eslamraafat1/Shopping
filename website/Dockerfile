# docker build --build-arg APP_URL=https://your-domain -t belmarra .
FROM node:24-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json .npmrc ./
RUN npm ci

# Also used to prepare the database: see the "setup" service in compose.yml.
FROM deps AS build
# Marketing pages are written once, here, with this address in their links.
ARG APP_URL=http://localhost:4310
ENV APP_URL=$APP_URL STANDALONE=1 NEXT_TELEMETRY_DISABLED=1
COPY . .
RUN npm run build

FROM node:24-alpine AS run
WORKDIR /app
ENV NODE_ENV=production NEXT_TELEMETRY_DISABLED=1 PORT=4310 HOSTNAME=0.0.0.0 UPLOAD_DIR=/data/uploads
COPY --from=build /app/.next/standalone ./
COPY --from=build /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY --from=build /app/scripts/jobs.mjs /app/scripts/env.mjs ./scripts/
RUN mkdir -p /data/uploads && chown -R node:node /data
USER node
VOLUME /data
EXPOSE 4310
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s CMD wget -qO- http://127.0.0.1:4310/api/v1/points >/dev/null || exit 1
CMD ["node", "server.js"]
