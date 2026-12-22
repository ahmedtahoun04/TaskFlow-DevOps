// Takes screenshots of the running stack with the installed Chrome browser, and
// fails if a dashboard panel shows no data. Run it after generate-traffic.js.
// Usage: node --env-file-if-exists=.env scripts/take-screenshots.js
// Set BROWSER=msedge to use Edge instead.
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const grafana = 'http://localhost:3001';
const prometheus = 'http://localhost:9090';
const folder = 'screenshots';

function explore(expr) {
  const loki = { type: 'loki', uid: 'loki' };
  const pane = {
    datasource: 'loki',
    queries: [{ refId: 'A', datasource: loki, expr }],
    range: { from: 'now-15m', to: 'now' },
  };
  return `${grafana}/explore?${new URLSearchParams({
    schemaVersion: 1,
    orgId: 1,
    panes: JSON.stringify({ a: pane }),
  })}`;
}

// "expected" is a text that shows the page has loaded its content.
const pages = [
  {
    name: 'grafana-dashboard',
    url: `${grafana}/d/taskflow?from=now-5m&to=now`,
    expected: 'Latest warnings and errors',
    height: 1480,
  },
  { name: 'loki-errors', url: explore('{service="app", level="error"}'), expected: 'Simulated' },
  { name: 'loki-search', url: explore('{service="app"} |= "does-not-exist"'), expected: '/api/tasks/does-not-exist' },
  { name: 'prometheus-targets', url: `${prometheus}/targets`, expected: 'app:3000', height: 480 },
  { name: 'prometheus-alerts', url: `${prometheus}/alerts`, expected: 'TaskFlowDown', height: 340 },
  { name: 'app-health', url: 'http://localhost:3000/health', expected: 'ok', height: 300 },
];

await mkdir(folder, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER ?? 'chrome' });
try {
  const context = await browser.newContext({ deviceScaleFactor: 1.5 });
  // One line per log entry, and no side menu, so that more fits on a picture.
  await context.addInitScript(() => {
    localStorage.setItem('grafana.explore.logs.wrapLogMessage', 'false');
    localStorage.setItem('grafana.navigation.docked', 'false');
  });
  const login = await context.request.post(`${grafana}/login`, {
    data: { user: 'admin', password: process.env.GRAFANA_ADMIN_PASSWORD },
  });
  if (!login.ok()) throw new Error(`Grafana login failed: HTTP ${login.status()}`);

  for (const { name, url, expected, height = 900 } of pages) {
    const page = await context.newPage();
    await page.setViewportSize({ width: 1600, height });
    await page.goto(url);
    await page.getByText(expected).first().waitFor();
    await page.waitForTimeout(5000); // charts are drawn after their data arrives
    await page.screenshot({ path: `${folder}/${name}.png` });
    const empty = await page.getByText('No data', { exact: true }).count();
    if (empty > 0) throw new Error(`${name}: ${empty} panels show "No data"`);
    console.log(`PASS: ${folder}/${name}.png`);
    await page.close();
  }
} finally {
  await browser.close();
}
