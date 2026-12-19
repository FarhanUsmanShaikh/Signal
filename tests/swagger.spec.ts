import { test, expect } from '@playwright/test';

test('OpenAPI covers the dashboard endpoints, filters and response examples', async ({ request }) => {
  const spec = await (await request.get('/api/openapi.json')).json();
  expect(spec.info.title).toBe('Signal API');
  expect(Object.keys(spec.paths).sort()).toEqual(['/api/services', '/api/summary', '/api/usage']);

  const services = spec.paths['/api/services'].get.responses[200].content['application/json'].schema;
  expect(services.example).toEqual(await (await request.get('/api/services')).json());

  for (const path of ['/api/usage', '/api/summary']) {
    const { parameters, responses } = spec.paths[path].get;
    expect(parameters.map((p: { name: string }) => p.name).sort()).toEqual([
      'from',
      'search',
      'service',
      'to',
    ]);
    for (const parameter of parameters) {
      expect(parameter).toMatchObject({ in: 'query', required: false });
    }
    const error = await request.get(path + '?from=2026-02-30');
    expect(error.status()).toBe(400);
    const badRequest = responses[400].content['application/json'].schema.properties;
    expect((await error.json()).message).toBe(badRequest.message.example);
  }

  const usage = spec.paths['/api/usage'].get.responses[200].content['application/json'].schema.items;
  const [reading] = await (await request.get('/api/usage?service=search&from=2026-10-30')).json();
  expect(usage.properties.p95_ms.nullable).toBe(true);
  expect(usage.required.sort()).toEqual(Object.keys(reading).sort());
  for (const [name, value] of Object.entries(reading)) {
    expect(usage.properties[name].example).toEqual(value);
  }
});

test('Swagger UI can execute a filtered summary against the backend', async ({ page }) => {
  await page.goto('http://localhost:3000/api/docs');
  const summary = page.locator('.opblock').filter({ hasText: '/api/summary' });
  await summary.locator('.opblock-summary-control').click();
  await summary.getByRole('button', { name: 'Try it out' }).click();
  await summary.locator('tr[data-param-name="service"] input').fill('reports');
  const result = page.waitForResponse((response) => new URL(response.url()).pathname === '/api/summary');
  await summary.getByRole('button', { name: 'Execute', exact: true }).click();
  const response = await result;
  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({
    total_requests: 318140,
    services: [{ service: 'reports' }],
  });
  await expect(summary.locator('.live-responses-table')).toContainText('318140');
});
