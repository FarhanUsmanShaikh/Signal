# Signal · Service health

**Turn service data into decisions.**

Signal gives an operations lead a first look at eight services over October 1–30, 2026. The source is a fixed snapshot. No credentials, database, or external API are needed.

**Start with search.** The overall error rate is 0.38%, but search went from 0.69% in the first 23 days to 2.70% in the final seven. Its average daily P95 rose from 271 ms to 1,059 ms. Select **Inspect search** and switch to **P95 latency** to see when the slowdown began. The data identifies symptoms. It cannot establish the cause.

## Run locally

Use Node.js 22 or 24 with npm. From this directory run

```sh
npm start
```

Open [localhost:5173](http://localhost:5173). Leave ports 5173 and 3000 free. Stop both servers with Ctrl+C.

On first use, `setup.cjs` installs missing dependencies with `npm ci` from the three lockfiles. This needs npm registry access or a populated cache. Later starts skip installation when all direct packages are present. After changing lockfiles, use `npm run install:all` for a clean reinstall.

## Using the page

- **Total requests** shows demand, **error rate** shows the share of requests that failed and **total cost** shows spend in USD. The small charts show each metric by day on its own scale.
- Search by service or region. The dropdown and inclusive date range narrow the same records across the whole page. **Reset filters** restores the complete snapshot.
- Hover or focus a chart legend item to highlight its line. Select a legend item or service name to inspect it. Select the single remaining service again to show all services for those dates.
- The shaded area marks the seven days used for a warning. On a phone, **View alert** jumps to the comparison. The table puts degrading services first and can be sorted by any column.
- **Data notes** explains the data assumptions and alert rules inside the dashboard.

## Data decisions

The original [service-usage.json](backend/src/service-usage.json) stays intact. [The cleaner](backend/src/usage/data-cleaner.ts) produces 240 daily records from 241 input rows.

| Observation | Decision |
| --- | --- |
| Two identical payments rows on October 12 | Keep one. Normalize case and whitespace, then compare the values for a date, service and region. Reject unknown conflicting rows instead of dropping one silently. |
| Two different payments rows on October 19 | **Unconfirmed inference.** The normal payments row has 95,398 requests. The mixed-case row has 588,035 requests and a 46 ms P95. Only web-gateway is missing that day and its surrounding values fit. Count the latter row under web-gateway only when the known row and surrounding conditions match. Both rows contribute to the totals. Confirm the label with the data owner before relying on that service breakdown. |
| Search cost is −$130.28 on October 9 | Assume a sign error and count $130.28. If it was a credit, the reported total is $260.56 too high. |
| Missing P95 for media-resize on October 5 and auth-api on October 15 | Preserve nulls, leave gaps in the chart and skip missing readings in averages. |
| A ledger row for October 25 appears out of sequence | Sort by date before returning records. |

[The service](backend/src/usage/usage.service.ts) adds costs in cents. Error rate is total errors divided by total requests, so busy days have the right weight. With no requests the displayed rate is zero. The latency summary is the mean of daily P95 values. Computing a period-wide P95 would require the underlying latency distributions.

A service is **Degrading** if its final seven calendar days have more than twice the earlier error rate and exceed 1%, or if their mean P95 more than doubles. Both periods must have at least seven distinct dates and nonzero total traffic. Otherwise the status is **Limited history**. A missing latency comparison leaves the error-rate check available. **Healthy** means neither comparison triggered an alert.

## How it fits together

NestJS reads the file once at startup. React and Vite fetch filtered records and summaries together. Requests from superseded filter changes are cancelled. Recharts draws daily series. The supplied data has a single region per service per day.

| Endpoint | Result |
| --- | --- |
| [GET /api/services](http://localhost:3000/api/services) | Sorted service names |
| [GET /api/usage](http://localhost:3000/api/usage?service=search&from=2026-10-24) | Cleaned rows including daily error rates |
| [GET /api/summary](http://localhost:3000/api/summary?search=eu-west) | Totals, per-service comparisons, alerts and full dataset date bounds |

Usage and summary accept the same optional filters. Use `service` for an exact service, `search` for a service or region substring, and `from` and `to` for dates in YYYY-MM-DD format. Invalid ranges and repeated filter keys return HTTP 400.

## Verification

| Command | What it checks |
| --- | --- |
| `npm test` | Jest tests for cleaning, the supplied file, calculations, thresholds, limited history and filters |
| `npm run build` | Compiles the API, copies its JSON and produces a type-checked frontend build |
| `npm run test:e2e` | Playwright checks the actual UI and API, including recovery, responsive layouts and an automated accessibility scan |

For browser tests, first run `npm test` to ensure dependencies are installed, then `npx playwright install chromium` once. Alternatively use installed Chrome by setting `PW_CHANNEL=chrome` in your environment. In PowerShell use `$env:PW_CHANNEL='chrome'`. The suite starts the app if needed.

With no filters the expected totals are **44,817,354 requests**, **168,255 errors**, **0.3754%** before display rounding and **$16,990.56**. Only search triggers an alert.

## One thing I would change

I would compare each service with its own historical range for the same weekday. The request chart shows regular weekend dips. A longer history would help distinguish ordinary weekly patterns from gradual slowdowns that never reach the current doubling threshold.
