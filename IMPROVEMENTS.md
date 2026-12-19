# Review notes

## What changed

- The dashboard puts the service trend beside the warning. The comparison shows old and recent values separately. A service can be isolated directly from the warning, the chart legend or the table.
- Daily charts, keyboard controls, local fonts, a mobile alert shortcut and a sortable table support a quick morning review. Search waits 240 ms after typing and cancels stale requests.
- The old summary ignored free-text search. The same filters now reach both endpoints. Failed requests have a retry action and empty searches have a reset.
- The original cleaner discarded 588,035 requests from a conflicting pair on October 19. Both records are now counted. The [README](README.md#data-decisions) explains the inferred label and the remaining uncertainty.
- The detector now uses calendar dates and requires enough earlier data. A short range cannot produce a false all-clear.
- The startup script checks the root dependencies too. The compiled backend includes its JSON file.

## Quick review

1. Start with `npm start`. Check the unfiltered totals against the [README](README.md#verification).
2. Select **Inspect search** and switch to **P95 latency**. Look for the rise toward the end of October.
3. Select **Last 7 days** and apply the dates. Check for **Limited history**.
4. Reset, then search for `eu-west`. Only reports should remain and the request total should be 318,140.
5. Clear search and sort the table by cost. The first descending result should be web-gateway.

The assessment uses a local snapshot. The [browser tests](tests/dashboard.spec.ts) cover the page and the [backend tests](backend/src/usage/usage.service.spec.ts) check calculations independently of the UI.
