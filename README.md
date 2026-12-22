# TaskFlow

A small task management REST API, used to practise packaging, deployment and
monitoring for ESOF401 (Software Deployment and Maintenance).

- [Interface contract](docs/contract.md): API, metrics, logs and settings
- [Docker image and CI pipeline](docs/deployment.md): how they work and how they were checked
- [Contributions](docs/contributions.md): who did what, including AI assistance

## Run locally

Requires Node.js 24 or newer, or 22.13 or newer within version 22.

```
npm ci
npm start
```

Then open <http://localhost:3000/health>. To change settings, copy `.env.example`
to `.env`. Tasks are kept in memory, so they are lost when the app stops.

Create a task (PowerShell):

```powershell
Invoke-RestMethod http://localhost:3000/api/tasks -Method Post -ContentType 'application/json' -Body '{"title":"Write report"}'
```

Check the code:

```
npm run lint
npm test
```

## Run with Docker

```
docker build -t taskflow .
docker run --rm -p 3000:3000 taskflow
```

Add settings with `-e`, for example `-e APP_OWNER="Your Name"`.

## Continuous integration

[GitHub Actions](.github/workflows/ci.yml) runs on every pull request into
`develop` or `main`: it checks the code style, runs the tests on Linux, then
builds and checks the Docker image.
