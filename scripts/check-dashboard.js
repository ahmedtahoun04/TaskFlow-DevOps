// Runs every query of the Grafana dashboard against Prometheus and fails if one
// is invalid or returns no data. Run it after generate-traffic.js.
// Usage: node scripts/check-dashboard.js [prometheus-url]
import { readFile } from 'node:fs/promises';

const prometheus = process.argv[2] ?? 'http://localhost:9090';
const file = new URL('../monitoring/grafana/dashboards/taskflow.json', import.meta.url);
const { panels } = JSON.parse(await readFile(file, 'utf8'));
let failed = false;

for (const panel of panels) {
  for (const { expr } of panel.targets) {
    // Grafana fills in these variables itself.
    const query = expr.replaceAll('$__rate_interval', '1m').replaceAll('$__range', '5m');
    const res = await fetch(`${prometheus}/api/v1/query?${new URLSearchParams({ query })}`);
    const { data, error } = await res.json();
    const values = data?.result.map((series) => Number(series.value[1])) ?? [];
    const ok = values.length > 0 && values.every(Number.isFinite);
    failed ||= !ok;
    console.log(`${ok ? 'PASS' : 'FAIL'}: ${panel.title}: ${error ?? `${values.length} series, ${values.slice(0, 4).join(', ')}`}`);
  }
}

process.exit(failed ? 1 : 0);
