# CI/CD pipeline

[ci.yml](../.github/workflows/ci.yml) runs on every pull request into `main`,
and again after a merge. Each stage runs only if the previous one passed.

| Stage | What it does |
|---|---|
| Build | `npm ci`, then ESLint |
| Test | All automated tests on Linux |
| Package | Builds the image, then runs [check-image.sh](../scripts/check-image.sh) |
| Compose stack | Starts all services, then runs [check-stack.sh](../scripts/check-stack.sh) |
| Publish image (`main` only) | Builds and checks the image, then pushes it to GitHub Container Registry as `sha-<commit>` |
| Deploy published image (`main` only) | Downloads that image on a new machine, starts the stack, checks it, then marks the image `latest` |

The pipeline can only read the repository. The last two stages may also write
packages. They log in with the token GitHub creates for each run, so no password
is stored.

The deployment runs on a temporary GitHub machine that is deleted afterwards. It
proves that the published image can be deployed, but it is not a public website.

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

## Key lines of the workflow

| Lines | Meaning |
|---|---|
| `on: pull_request` and `push` to `main` | Checks every change before it is merged, and again after |
| `needs: build` | A stage starts only if the one before it passed |
| `permissions: contents: read` | The pipeline cannot change the code. Only two stages may write packages. |
| `npm ci` | Installs exactly the versions in `package-lock.json` |
| `if: github.event_name == 'push'` | Pull requests never publish an image |
| `secrets.GITHUB_TOKEN` | A temporary password that GitHub creates for each run |
| `sha-<commit>` tag | Shows exactly which code is in an image, and makes it possible to go back to it |
| `docker compose up --no-build` | The deployment uses the published image, not a new one |

The Grafana password in the pipeline is random, new for every run, and hidden in
the logs.
