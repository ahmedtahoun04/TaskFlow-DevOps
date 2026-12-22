# Troubleshooting

Start with these two commands. They show which service has a problem and why:

```
docker compose ps -a
docker compose logs --tail 50 <service>
```

The services are `app`, `prometheus`, `grafana`, `loki` and `alloy`.

| Problem | Cause | Solution |
|---|---|---|
| `Copy .env.example to .env and set GRAFANA_ADMIN_PASSWORD` | The password is missing | Do what the message says, then start again |
| `Cannot connect to the Docker daemon` | Docker is not running | Start Docker Desktop and wait until it is ready |
| `port is already allocated` | Another program uses port 3000, 3001 or 9090 | Stop that program. If you ran `npm start`, stop it with Ctrl+C. |
| Grafana rejects the password | It keeps the password from its first start | Delete only its settings: `docker compose down`, `docker volume rm taskflow_grafana-data`, then start again. The dashboard is loaded from a file, so nothing else is lost. |
| Dashboard shows "No data" | No recent requests | Run `node scripts/generate-traffic.js 120` and wait 30 seconds |
| No server errors in the traffic | Simulated errors are off | Set `ENABLE_FAULT_INJECTION=true` in `.env`, then `docker compose up -d` |
| The error rate alert does not fire during the traffic script | Normal requests from the last two minutes keep the error rate below 5% | Run it for longer: `node scripts/generate-traffic.js 240` |
| Prometheus shows the app as DOWN | The app stopped or is not healthy | `docker compose logs app` |
| No logs in Grafana | Alloy cannot read from Docker | `docker compose logs alloy`. Alloy needs up to 10 seconds to notice a new container. |
| `/health` and `/metrics` are missing in the logs | Successful calls are logged as `debug` | Expected. Set `LOG_LEVEL=debug` to see them. |
| The app stops at once with exit code 1 | `PORT` or `LOG_LEVEL` is invalid | The last log line names the wrong setting |
| Tasks are gone after a restart | They are kept in memory | Expected, see [Architecture](ARCHITECTURE.md#limits) |
| `bash` is not found on Windows | The check scripts need Bash | Run them in Git Bash |

To start again from nothing, `docker compose down -v` deletes all containers,
metrics, logs and Grafana settings.
