---
name: Overpass API endpoints
description: Which Overpass API mirrors work from Replit server environments and why
---

## Rule
Never use `overpass-api.de` as the primary endpoint from a Node.js server process on Replit.

## Working endpoints (confirmed June 2026)
1. `https://maps.mail.ru/osm/tools/overpass/api/interpreter` — primary, 200 OK
2. `https://overpass.openstreetmap.fr/api/interpreter` — secondary, 200 OK

## Broken endpoints
- `https://overpass-api.de/api/interpreter` — returns 406 (curl) or 504 (Node.js fetch) from Replit server IPs
- `https://overpass.kumi.systems/api/interpreter` — returns 429 (rate limited)
- `https://overpass.private.coffee/api/interpreter` — times out

## Why
Replit's server IPs appear rate-limited or blocked by overpass-api.de. curl from bash works (different User-Agent/TLS behavior) but Node.js fetch does not, even with User-Agent header added.

## How to apply
In `artifacts/api-server/src/lib/overpass.ts`, keep `OVERPASS_ENDPOINTS` ordered with working mirrors first. Always include `User-Agent: SigmaLeads/1.0` and `Accept: application/json, */*` in fetch headers.

## Rate limiting
Running 6+ parallel scrapes triggers 429s on the mirrors. Sequential scraping is more reliable. Stagger requests or use delays between parallel city scrapes.
