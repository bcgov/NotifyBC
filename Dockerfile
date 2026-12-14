# syntax=docker/dockerfile:1
ARG nodeVersion=lts

FROM node:${nodeVersion}-slim AS build

RUN apt-get update \
    && apt-get install -y --no-install-recommends build-essential curl libssl-dev \
    && rm -rf /var/lib/apt/lists/* \
    && mkdir -p /home/node/app \
    && chown node:node /home/node/app

WORKDIR /home/node/app
COPY --chown=node:node . .
COPY --chown=node:node <<EOF src/config.local.ts
module.exports = {
  adminIps: ['0.0.0.0/0'],
  queue: {
    connection: null,
  },
};
EOF

USER node
RUN npm ci

FROM build AS compiled
RUN npm run build

FROM compiled AS production-dependencies
RUN npm prune --omit=dev --ignore-scripts

FROM scratch AS runtime-files
COPY --from=production-dependencies /home/node/app/node_modules /runtime/node_modules
COPY --from=compiled /home/node/app/package.json /runtime/package.json
COPY --from=compiled /home/node/app/dist /runtime/dist
COPY --from=compiled /home/node/app/client/dist /runtime/client/dist
COPY --from=compiled /home/node/app/server/database /runtime/server/database

FROM node:${nodeVersion}-slim AS runtime
ENV HOST=0.0.0.0 PORT=3000 SMTP_PORT=2525 NODE_ENV=production NOTIFYBC_WORKER_PROCESS_COUNT=1

# OpenShift assigns an arbitrary UID; Node 26 images restrict this directory to its owner.
RUN chmod 755 /home/node
COPY --from=runtime-files --chown=node:node /runtime/ /home/node/app/
WORKDIR /home/node/app

USER node
EXPOSE ${PORT} ${SMTP_PORT}
CMD ["node", "dist/main.js"]
