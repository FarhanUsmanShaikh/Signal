# Signal · Service health dashboard

**Turn service data into decisions.** Signal helps an operations lead decide which of eight services to investigate first. It covers October 1–30, 2026.

**Start with Search.** The 30-day error rate across all services was 0.38%. In the final week, Search handled **15% of requests** but accounted for **67% of errors**.

| Search | Oct 1–23 | Oct 24–30 |
| --- | ---: | ---: |
| Error rate | 0.69% | 2.70% |
| Average daily P95 latency | 271 ms | 1,059 ms |

## Run locally

With Node.js 22 or 24 and npm installed, run this command from the repository root.

```sh
npm start
```

Open [localhost:5173](http://localhost:5173). The first run installs dependencies from the lockfiles using the npm registry or local cache. Leave ports `5173` and `3000` free. **Ctrl+C** stops both servers. No database, credentials or `.env` file are required.

Open [Swagger UI](http://localhost:3000/api/docs) to explore the three endpoints or [download the OpenAPI JSON](http://localhost:3000/api/openapi.json) to import into an API client.

![Signal shows the final week shaded on the trend chart and the Search warning alongside it.](docs/images/desktop.png)

<details>
<summary>Mobile preview</summary>

<img src="docs/images/mobile.png" width="320" alt="Mobile dashboard with the View alert shortcut, chart controls and Search comparison">

</details>

## A quick walkthrough

1. Select **Inspect search** and switch to **P95 latency**. The daily P95 reaches 1,389 ms on October 30. Switch to **Requests** to compare traffic over the same dates.
2. Select **Show all services**. Open the date picker, choose **Last 7 days** and apply. The status becomes **Limited history** because the filter excludes the earlier comparison period.
3. **Reset filters** and search for `eu-west`. The cards, chart and table narrow to `reports` with 318,140 requests. Clear the search and sort by **Cost** to see which service costs the most.

<details>
<summary>Verify the 15% and 67% figures</summary>

Compare the [Search summary](http://localhost:3000/api/summary?service=search&from=2026-10-24) with the [all-service summary](http://localhost:3000/api/summary?from=2026-10-24) for October 24–30. Search received 1,564,182 of 10,454,127 requests and recorded 42,156 of 62,655 errors. The snapshot shows where to investigate. Finding the cause would require logs or traces.

</details>

## Data decisions

The [cleaner](backend/src/usage/data-cleaner.ts) returns **240 daily readings from 241 rows** without editing the [source JSON](backend/src/service-usage.json). The same assumptions appear under **Data notes** in the dashboard.

| Observation | Handling |
| --- | --- |
| Identical payments rows on Oct 12 | Normalize service and region names, then keep one copy. Reject unexpected conflicts for the same date, service and region. |
| Two different payments rows on Oct 19 | **Unconfirmed label.** Keep 95,398 requests under `payments-api`. Count the `Payments-API` row (588,035 requests, 46 ms P95) under `web-gateway`. Its traffic and latency fit the only missing service that day. This exception applies only to the supplied pair. |
| Search cost of `−$130.28` on Oct 9 | **Assumed sign error.** Count `$130.28`. If the entry was a credit, this overstates spend by `$260.56`. |
| Missing P95 for `media-resize` on Oct 5 and `auth-api` on Oct 15 | Keep the gaps and exclude missing values from latency averages. |
| Oct 25 ledger entry among Oct 26 rows | Sort all readings by date. |

<details>
<summary><strong>Metrics and alert rules</strong></summary>

- **Total requests** measures demand. **Error rate** is total errors divided by total requests, expressed as a percentage. With zero requests it displays 0%. **Total cost** sums integer cents before conversion to USD.
- **P95** is the time within which 95% of requests finish. Signal averages the available daily P95s. A true percentile across the whole period would need the underlying latency distributions.
- Signal compares the final seven calendar days with all earlier dates in view. A service is **Degrading** if its error rate more than doubles and exceeds 1%, or if its average P95 more than doubles.
- **Limited history** means either period has fewer than seven distinct days or zero total traffic. If latency is missing for an entire period, only the error check runs. **Healthy** means no check triggered.

</details>

## How it works

NestJS loads and cleans the file once at startup. Keeping 240 readings in memory makes filtering inexpensive. React requests readings and summaries together from `/api` using the same filters. Search waits 240 ms after typing and cancels stale requests.

| Where to look | Responsibility |
| --- | --- |
| [Startup](setup.cjs) and [scripts](package.json) | Check dependencies and start both servers together |
| [Controller](backend/src/usage/usage.controller.ts) and [service](backend/src/usage/usage.service.ts) | Validate filters, compute totals and compare periods |
| [Shared types](backend/src/usage/usage.types.ts) and [API client](frontend/src/api.ts) | Keep TypeScript response shapes consistent across the API and UI |
| [React page](frontend/src/App.tsx) and [components](frontend/src/components) | Coordinate filters, Recharts trends, alerts, sorting, empty results and retries |

## Explore the API

In [Swagger UI](http://localhost:3000/api/docs), expand `GET /api/summary`, select **Try it out**, leave `service` set to `search` and choose **Execute**. The response should show 6,930,654 requests and one alert. Clear `service` to include all eight services.

<details>
<summary>Endpoint reference and example response</summary>

| GET endpoint | Returns |
| --- | --- |
| [`/api/services`](http://localhost:3000/api/services) | Sorted service names |
| [`/api/usage`](http://localhost:3000/api/usage?service=search&from=2026-10-30) | Cleaned daily readings with error rates |
| [`/api/summary`](http://localhost:3000/api/summary) | Filtered totals, service comparisons, alerts and full dataset date bounds |

Usage and summary accept `service` for an exact name, `search` for a service or region substring, and inclusive `from` and `to` dates in `YYYY-MM-DD` format. Invalid dates, reversed ranges and repeated filter keys return HTTP 400.

```http
GET /api/usage?service=search&from=2026-10-30
```

```json
[
  {
    "date": "2026-10-30",
    "service": "search",
    "region": "ap-southeast-1",
    "requests": 276439,
    "errors": 9911,
    "p95_ms": 1389,
    "cost_usd": 132.04,
    "error_rate": 3.5852
  }
]
```

</details>

## Verification

The unfiltered [summary](http://localhost:3000/api/summary) should report **44,817,354 requests**, **168,255 errors** (0.3754%) and **$16,990.56** in costs. Only Search should trigger an alert.

| Command | Coverage |
| --- | --- |
| `npm test` | 22 Jest tests for [cleaning](backend/src/usage/data-cleaner.spec.ts), [calculations, thresholds and filters](backend/src/usage/usage.service.spec.ts) |
| `npm run build` | Compile the backend, copy the dataset and build the type-checked frontend |
| `npm run test:e2e` | 13 Playwright checks covering the [dashboard and API](tests/dashboard.spec.ts), mobile layouts, recovery, accessibility and [Swagger](tests/swagger.spec.ts) |

For browser tests, run `npm test` first, then `npx playwright install chromium` once. To use installed Chrome instead, set `$env:PW_CHANNEL='chrome'` in PowerShell. The suite can start the dashboard itself.

## Deploy to Vercel

Import the GitHub repository as **one project** and leave the root directory at `./`. Keep the default install, build and output settings. No environment variables or database are required.

[vercel.json](vercel.json) uses [Vercel Services](https://vercel.com/docs/services) (beta) to send `/api/*` to NestJS and all other requests to the Vite frontend. Both use the same domain. Locally, `npm start` uses Vite's proxy for the same paths.

After deployment, check that `/api/services` returns eight names, open `/api/docs` and run the Search summary. Verify that the dashboard loads in a private browser window before sharing the link.

## What I would change

Request volume dips on weekends. With more history, I would compare each service with its own past performance on the same weekday. That would help reveal gradual slowdowns that never cross the doubling threshold.

**Development note.** I used Codex to inspect the data, build and refine the dashboard, and run the checks above.
