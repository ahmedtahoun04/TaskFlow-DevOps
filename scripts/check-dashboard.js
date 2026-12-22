// Runs every query of the Grafana dashboard through Grafana and fails if one is
// invalid or returns no data. Run it after generate-traffic.js.
// Usage: node --env-file-if-exists=.env scripts/check-dashboard.js [grafana-url]
import { readFile } from 'node:fs/promises';

const grafana = process.argv[2] ?? 'http://localhost:3001';
const login = Buffer.from(`admin:${process.env.GRAFANA_ADMIN_PASSWORD}`).toString('base64');
const file = new URL('../monitoring/grafana/dashboards/taskflow.json', import.meta.url);
const { panels } = JSON.parse(await readFile(file, 'utf8'));
const queryPaths = { prometheus: 'api/v1/query', loki: 'loki/api/v1/query_range' };
let failed = false;

// Returns a short description of the data, or throws if there is none.
async function run(source, expr) {
  // Grafana fills in these variables itself.
  const query = expr
    .replaceAll('$__rate_interval', '1m')
    .replaceAll('$__range', '5m')
    .replaceAll('$__auto', '1m');
  const url = `${grafana}/api/datasources/proxy/uid/${source}/${queryPaths[source]}?${new URLSearchParams({ query })}`;
  const res = await fetch(url, { headers: { Authorization: `Basic ${login}` } });
  const text = await res.text();
  if (!res.ok) throw new Error(`HTTP ${res.status} ${text.slice(0, 200)}`);

  const { result, resultType } = JSON.parse(text).data;
  if (result.length === 0) throw new Error('no data');
  if (resultType === 'streams') {
    return `${result.reduce((sum, stream) => sum + stream.values.length, 0)} log lines`;
  }
  const values = result.map((series) => Number((series.value ?? series.values.at(-1))[1]));
  if (!values.every(Number.isFinite)) throw new Error(`not a number: ${values.join(', ')}`);
  return `${values.length} series, ${values.slice(0, 4).join(', ')}`;
}

for (const panel of panels) {
  for (const { expr } of panel.targets) {
    try {
      console.log(`PASS: ${panel.title}: ${await run(panel.datasource.uid, expr)}`);
    } catch (err) {
      failed = true;
      console.log(`FAIL: ${panel.title}: ${err.message}`);
    }
  }
}

// Not process.exit(), which can crash on Windows while connections are closing.
process.exitCode = failed ? 1 : 0;
