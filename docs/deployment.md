# Docker image and CI pipeline

## Docker image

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

## CI pipeline

[ci.yml](../.github/workflows/ci.yml) runs on every pull request into `develop`
or `main`, and again after a merge. Each stage runs only if the previous one passed.

| Stage | What it does |
|---|---|
| Build | `npm ci`, then ESLint |
| Test | All automated tests on Linux |
| Package | Builds the image, then runs [check-image.sh](../scripts/check-image.sh) |

The pipeline can only read the repository and uses no secrets.

`check-image.sh` fails the pipeline unless the image:

- is at most 250 MB unpacked
- contains only `node_modules`, `package.json` and `src`, without development tools
- does not run as root
- becomes healthy within 30 seconds
- stops with exit code 0 on `docker stop`

Run the same check locally (Git Bash or Linux):

```
docker build -t taskflow .
bash scripts/check-image.sh taskflow
```

## Verification

| Check | Result |
|---|---|
| Build and test commands on Ubuntu, Node 20 | Passed on 2026-12-22 |
| Build stage fails on a lint error, test stage on broken code | Confirmed on 2026-12-22 |
| Dockerfile steps run by hand on Ubuntu, without Docker | Passed on 2026-12-22 |
| `check-image.sh` rejects six kinds of bad image (simulated Docker) | Confirmed on 2026-12-22 |
| Real `docker build` and `check-image.sh` | **Not run yet** |
| Pipeline run on GitHub | **Not run yet** |
