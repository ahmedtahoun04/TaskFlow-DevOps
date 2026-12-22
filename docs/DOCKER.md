# Docker

## Image

| Choice in the [Dockerfile](../Dockerfile) | Reason |
|---|---|
| `node:26.15.1-alpine` | Official image, about 63 MB compressed instead of 447 MB for the default one. The exact version keeps Node the same in every build, although the publisher can still update the Alpine files underneath. |
| Separate `dependencies` stage | npm's cache never reaches the final image |
| `npm ci --omit=dev` | Installs the exact locked versions, without test and lint tools |
| Dependencies copied before `src` | Docker reuses that layer when only the code changes |
| `USER node` | The app does not run as root and cannot change its own files |
| `HEALTHCHECK` on `/health` | Docker can tell "running" from "working" |
| `CMD ["node", ...]`, not `npm start` | Node receives `SIGTERM` directly and shuts down cleanly |

[.dockerignore](../.dockerignore) ignores everything and then allows only
`package.json`, `package-lock.json` and `src`, so a local `.env` cannot end up in
the image.

## Compose

[docker-compose.yml](../docker-compose.yml) runs the app, Prometheus, Grafana, Loki and
Alloy.

| Choice | Reason |
|---|---|
| One named network | Services reach each other by name, such as `app:3000` |
| Ports on `127.0.0.1` only | Nothing is reachable from other computers |
| Named volumes | Metrics, logs and Grafana settings survive `docker compose down` |
| Health checks on every service | `--wait` returns only when everything works |
| Prometheus does not wait for the app | Monitoring must also run when the app is down |
| Grafana password required from `.env` | No password in Git, and no default password |
| Grafana data sources loaded from files | No manual setup, so every start is the same |
| Alloy and Loki each have their own container | One container does one job, so each can be updated or restarted alone |

## Data

| Volume | Contains | Kept for |
|---|---|---|
| `prometheus-data` | Metrics | 7 days |
| `loki-data` | Logs | 7 days |
| `grafana-data` | Grafana's own settings and users | Until deleted |

`docker compose down` keeps the volumes. `docker compose down -v` deletes them.
Tasks are kept in the app's memory, so they are lost whenever it restarts.
