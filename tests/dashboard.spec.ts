import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('44,817,354')).toBeVisible();
  await expect(page.locator('vite-error-overlay')).toHaveCount(0);
});

test('initial report, service drill-down and reset', async ({ page }) => {
  await expect(page.locator('tbody tr')).toHaveCount(8);
  await expect(page.locator('tbody tr').first()).toContainText('Degrading');
  await expect(page.getByText('$16,990.56')).toBeVisible();
  await expect(page.locator('.brief')).toContainText('1,059 ms');
  await page.getByRole('button', { name: 'Inspect search' }).click();
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await expect(page.locator('.number').first()).toHaveText('6,930,654');
  await expect(page.locator('.recharts-line-curve')).toHaveCount(1);
  await page.getByRole('button', { name: 'Show all services' }).click();
  await expect(page.locator('tbody tr')).toHaveCount(8);
});

test('search updates summary, chart, table and health, including no matches', async ({ page }) => {
  const search = page.getByRole('searchbox');
  await search.fill('EU-WEST');
  await expect(page.locator('.legend button')).toHaveText(['reports']);
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await expect(page.locator('.number').first()).toHaveText('318,140');
  await expect(page.locator('.brief')).toContainText('No spikes detected');
  await search.fill('xyzabc');
  await expect(page.getByText('No matching services')).toBeVisible();
  await page.getByRole('button', { name: 'Clear filters' }).click();
  await expect(page.locator('tbody tr')).toHaveCount(8);
});

test('date validation, short history and full range', async ({ page }) => {
  await page.getByRole('button', { name: /Oct 1 – Oct 30/ }).click();
  await page.getByLabel('From', { exact: true }).fill('2026-10-22');
  await page.getByLabel('To', { exact: true }).fill('2026-10-20');
  await expect(page.getByRole('button', { name: 'Apply dates' })).toBeDisabled();
  await page.getByRole('button', { name: 'Last 7 days' }).click();
  await page.getByRole('button', { name: 'Apply dates' }).click();
  await expect(page.getByText('More history needed')).toBeVisible();
  await expect(page.getByText('Limited history', { exact: true })).toHaveCount(9);
  await page.getByRole('button', { name: 'Use full range' }).click();
  await expect(page.getByText('44,817,354')).toBeVisible();
});

test('chart metric, legend filter, service selection and sorting', async ({ page }) => {
  const metric = page.getByRole('button', { name: 'P95 latency' });
  await metric.click();
  await expect(metric).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.legend').getByText('auth-api').click();
  await expect(page.getByRole('combobox')).toHaveValue('auth-api');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await page.getByRole('combobox').selectOption('all');
  await expect(page.locator('tbody tr')).toHaveCount(8);
  await page.locator('thead').getByText('Cost').click();
  await expect(page.locator('tbody tr').first()).toContainText('web-gateway');
  await page.locator('thead').getByText('Cost').click();
  await expect(page.locator('tbody tr').first()).toContainText('notifications');
});

test('API rejects invalid query parameters and agrees with usage records', async ({ request }) => {
  for (const q of ['from=2026-02-30', 'from=2026-10-22&to=2026-10-21', 'service=x&service=y']) {
    expect((await request.get('/api/summary?' + q)).status()).toBe(400);
  }
  const query = '?service=search&from=2026-10-24&search=ap-southeast';
  const rows = await (await request.get('/api/usage' + query)).json();
  const summary = await (await request.get('/api/summary' + query)).json();
  expect(rows).toHaveLength(7);
  expect(summary.total_requests).toEqual(
    rows.reduce((sum: number, r: { requests: number }) => sum + r.requests, 0),
  );
});

test('failure and retry after a filter change', async ({ page }) => {
  await page.route('**/api/summary**', (route) => route.fulfill({ status: 503 }));
  await page.getByRole('combobox').selectOption('ledger');
  await expect(page.getByRole('alert')).toContainText('Unable to load');
  await page.unroute('**/api/summary**');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('.number').first()).toHaveText('1,856,519');
});

test('narrow screens keep chart, notes and controls usable', async ({ page }) => {
  for (const width of [320, 390, 600, 768, 1024]) {
    await page.setViewportSize({ width, height: 844 });
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await expect(page.locator('.plot svg').first()).toBeVisible();
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole('button', { name: 'Data notes' }).click();
  await expect(page.getByRole('dialog')).toContainText('unconfirmed');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await page.getByRole('button', { name: 'Inspect search' }).click();
  await expect(page.locator('tbody tr')).toHaveCount(1);
});

test('combined service and region filters do not silently reset', async ({ page }) => {
  await page.getByRole('searchbox').fill('eu-west');
  await expect(page.locator('tbody tr')).toHaveCount(1);
  await page.getByRole('combobox').selectOption('search');
  await expect(page.getByText('No matching services')).toBeVisible();
  await page.getByRole('button', { name: 'Clear search', exact: true }).click();
  await expect(page.locator('.number').first()).toHaveText('6,930,654');
});
test('basic accessibility checks', async ({ page }) => {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  expect(
    results.violations.map((v) => ({
      rule: v.id,
      nodes: v.nodes.map((n) => [n.target, n.failureSummary]),
    })),
  ).toEqual([]);
});

test('single-day selection shows missing P95 without inventing a zero', async ({ page }) => {
  await page.getByRole('combobox').selectOption('auth-api');
  await page.getByRole('button', { name: /Oct 1 – Oct 30/ }).click();
  await page.getByLabel('From', { exact: true }).fill('2026-10-15');
  await page.getByLabel('To', { exact: true }).fill('2026-10-15');
  await page.getByRole('button', { name: 'Apply dates' }).click();
  await page.getByRole('button', { name: 'P95 latency' }).click();
  await expect(page.getByText('No P95 reading for this selection.')).toBeVisible();
  await expect(page.locator('tbody tr')).toContainText('—');
  await page.getByRole('button', { name: 'Error rate', exact: true }).first().click();
  await expect(page.locator('.recharts-line-dot')).toBeVisible();
});
test('mobile shortcut leads to the alert and the chart remains accessible', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await page.getByRole('link', { name: /View alert/ }).click();
  await expect(page.getByRole('button', { name: 'Inspect search' })).toBeInViewport();
  await page.getByRole('button', { name: 'Inspect search' }).click();
  await expect(page.locator('.plot')).toBeInViewport();
});
