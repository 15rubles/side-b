# SIDE B · Storefront and staff desk

Two React applications share one Spring MVC store. A shopper sees records, equipment, a setup builder, a bag and printable receipts. Staff see incoming orders, sales, low stock, product and category editors, promotion controls and the inventory log.

![SIDE B storefront with a vinyl sleeve and the original record catalog](docs/screens/store.png)

## Run both sites

Run the commands below from `side-b-web`. See the [root guide](../README.md) for instructions from the repository root. Docker Compose v2 with `include` support loads its configuration and starts MySQL, the API and both Nginx sites.

```sh
docker compose up -d --build --wait
```

| Site | Login | Password |
|---|---|---|
| [Customer · port 3000](http://127.0.0.1:3000/) | `user` or `george` | `password` |
| [Staff · port 3001](http://127.0.0.1:3001/) | `admin` | `password` |

Open the two links in separate windows. Use `docker compose stop` to stop all services and keep the database. `SHOP_PORT` and `DESK_PORT` change the host ports. [Swagger](http://127.0.0.1:8080/swagger-ui/index.html) documents the API.

## Try a purchase

1. In the store, select Currents, add it to the bag twice and apply `VINYL15`. Two copies at $34.99, a $10.50 discount and $5 shipping produce a $64.48 total.
2. Confirm the sample address and place the order. Checkout uses sample data without a card charge.
3. Find the order number in the staff queue and mark it Processing. The receipt updates in the first window. Cancel before shipping to see inventory return.
4. Try **Build a setup**. Pick an eligible turntable, speakers or headphones, one accessory and an LP. The API verifies all four selections and calculates `BUNDLE20`. The equipment list reflects the classroom catalog.
5. Save an unavailable title and leave the store open. When staff restock it, the signed-in customer sees a notification.

| Listening setup | Customer tracking |
|---|---|
| ![Setup builder](docs/screens/builder.png) | ![Customer receipt](docs/screens/tracking.png) |
| Staff overview | Fulfillment |
| ![Sales and inventory](docs/screens/dashboard.png) | ![Orders and status controls](docs/screens/fulfillment.png) |

[See the phone layout](docs/screens/mobile.png). The staff screenshots use orders created in the QA database. A new store starts with an empty queue.

## Development

Start the API on port 8080. With Node 22 installed, run `npm ci` and `npm run dev`. Use the Vite URL for the storefront and append `/admin.html` for staff. Vite and Nginx proxy `/api` requests to the same backend. The browser loads the supplied Record Shop artwork from `public/covers`.

| Location | Responsibility |
|---|---|
| [customer-web](customer-web) | Navigation, record sleeves, catalog, saved products, setup builder, bag, address form, order history and printing |
| [admin-web](admin-web) | Staff access, Recharts dashboard, queue, inventory and promotion forms |
| [shared/data.ts](shared/data.ts) | TypeScript data types, filtering, sorting and display helpers |
| [shared/store.tsx](shared/store.tsx) | Session, authenticated fetch, TanStack Query, EventSource and notifications |
| [site.conf.template](site.conf.template) | Chooses the entry point and disables buffering for the event stream |

This listener in `shared/store.tsx` connects both applications to committed store changes.

```tsx
const stream = new EventSource('/api/events')
stream.onmessage = () => {
  connected(true)
  void cache.invalidateQueries()
}
```

The event contains only a refresh signal. Each tab requests fresh data with its own credentials. The server decides which rows it may read. Sessions use `sessionStorage` and sign-out clears the in-memory query cache. A new API signing key requires a fresh login.

## Verification

Run `npm run lint`, `npm test` and `npm run build` for ESLint, five Vitest cases and a production build with TypeScript checking. To exercise the full stack from this folder use PowerShell 7, Node 22, Docker and the sibling `side-b-api` directory.

```powershell
pwsh -NoProfile -File scripts/verify.ps1
```

The script installs locked dependencies and Chromium, then starts the isolated `side-b-qa` project. It replays 55 Insomnia requests with 142 checks, runs five Playwright scenarios and races two buyers for a single record. It stops the QA stack afterwards. QA uses its own volume and loopback ports 13000, 13001, 18080 and 33307. Repeated runs retain sample transactions there. Run the Java tests separately from `side-b-api` with `mvn clean verify`.

The browser suite covers a 390-pixel mobile viewport, live fulfillment, cancellation, conflicting edits, signup permissions, saved products and bundle pricing. For a screenshot refresh, set `SCREENSHOTS=1` when running Playwright against the QA stack. The GitHub workflow checks the web build and image. Registry publishing is configured for version tags.
