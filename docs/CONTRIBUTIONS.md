# Contributions

TaskFlow is an individual project by Ahmed Abdelaziz Ahmed Tahoun
([ahmedtahoun04](https://github.com/ahmedtahoun04)). It was first planned as a
pair project, so some early commit messages mention two students. No one else
contributed any work.

Ahmed sets the requirements, approves each step, and is responsible for
reviewing, running and explaining the result. Most of the code, configuration
and documentation was written with an AI tool: see
[AI assistance](AI-ASSISTANCE.md).

Completed work is listed only once it has been done.

| Work | Test evidence |
|---|---|
| Backend: API, health, metrics, logging, tests | 36 automated tests pass on Windows and on GitHub |
| Dockerfile and image checks | See [Docker image and CI pipeline](deployment.md#verification) |
| Docker Compose with Prometheus and Grafana | See [Docker image and CI pipeline](deployment.md#verification) |
| Dashboard, alert rules and traffic script | See [Monitoring](MONITORING.md#checks-in-the-pipeline) |
| Log collection with Loki and Alloy | See [Monitoring](MONITORING.md#checks-in-the-pipeline) |
| CI/CD pipeline: build, test, package, Compose stack, publish, deploy | See [Docker image and CI pipeline](deployment.md#verification) |
