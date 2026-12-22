# One place for the Node version. Keep the major version in step with ci.yml.
FROM node:26.15.1-alpine AS base
WORKDIR /app

# Install production dependencies in a separate stage, so npm's cache and
# download leftovers never reach the final image.
FROM base AS dependencies
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM base
ENV NODE_ENV=production

# Dependencies change less often than code. Copying them first lets Docker
# reuse this layer when only the code changes.
COPY --from=dependencies /app/node_modules ./node_modules
COPY package.json ./
COPY src ./src

# The files stay owned by root, so the app cannot change its own code.
USER node

# Documents the default port. It does not publish it.
EXPOSE 3000

HEALTHCHECK --interval=10s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -q --spider "http://127.0.0.1:${PORT:-3000}/health" || exit 1

# Start node directly, not through npm, so that it receives SIGTERM from
# "docker stop" and can shut down cleanly.
CMD ["node", "src/server.js"]
