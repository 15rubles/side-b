# SIDE B API reference

Use `http://127.0.0.1:8080` as the base address from Insomnia. The two web apps add `/api` at their own origins. The proxy removes that prefix. [Swagger UI](http://127.0.0.1:8080/swagger-ui/index.html) and the [OpenAPI schema](http://127.0.0.1:8080/v3/api-docs) reflect the current application.

## Sign in

Send a JSON body to `POST /login`.

```json
{
  "username": "user",
  "password": "password"
}
```

The response contains `token` and `user`. Set the header `Authorization: Bearer <token>` on protected requests. The ID comes from the signed token. A session lasts eight hours or until its signing key changes. Use the seeded `admin` account with the same classroom password for staff operations.

`POST /register` accepts `username`, `password` and `confirmPassword`. The starter's optional `role` field is accepted for compatibility. The server assigns `ROLE_USER` to every public registration. Usernames allow letters, digits, periods, underscores and hyphens, with a length of 2–50. Passwords require 6–72 characters.

## Catalog

| Method | Path | Who | Behavior |
|---|---|---|---|
| GET | `/categories` | Public | All categories |
| GET | `/categories/{id}` | Public | One category |
| GET | `/categories/{id}/products` | Public | Products for an existing category |
| POST | `/categories` | Staff | Create with `name` and `description` |
| PUT, DELETE | `/categories/{id}` | Staff | Replace or delete an unused category |
| GET | `/products` | Public | Combine `cat`, `minPrice`, `maxPrice` and `subCategory` |
| GET | `/products/{id}` | Public | Product, stock, version and setup type |
| GET | `/products/popular` | Public | Product IDs by units sold, excluding cancelled orders |
| POST | `/products` | Staff | Create a listing with a generated ID |
| PUT, DELETE | `/products/{id}` | Staff | Update a listing or remove an unreferenced product |
| GET | `/events` | Public | Server-sent `connected` and `refresh` messages |

Try `GET /products?cat=1&minPrice=32&maxPrice=33&subCategory=Rock`. Both price endpoints are inclusive, and genre ignores case. In the original dataset two LPs match.

Product updates replace all editable fields. Copy the current `name`, `price`, `categoryId`, `description`, `subCategory`, `stock`, `featured` and `imageUrl`. Include the current `version` to reject stale writes. The staff desk does this automatically. The course client can omit it. When another request has changed the version, reload the item before retrying.

## Customer account

| Method | Path | Behavior |
|---|---|---|
| GET, PUT | `/profile` | Read or replace the caller's address and contact fields |
| GET | `/wishlist` | List saved product IDs |
| PUT, DELETE | `/wishlist/{id}` | Save or remove one product |
| GET, DELETE | `/cart` | Read or empty the bag |
| POST | `/cart/products/{id}` | Add one or increment an existing line |
| PUT | `/cart/products/{id}` | Set the quantity with `{"quantity":2}`. Zero removes the line |
| DELETE | `/cart/products/{id}` | Remove a line |
| POST | `/cart/setup` | Add four different eligible products together, for example `[41,42,44,5]` |
| GET | `/orders/quote?promo=VINYL15` | Calculate an optional discount and shipping |
| POST | `/orders?promo=VINYL15` | Buy the current bag. The promo parameter is optional |
| GET | `/orders` | List the caller's orders, newest first |
| GET | `/orders/{id}` | Read a receipt and status history |
| POST | `/orders/{id}/cancel` | Cancel an owned order before shipment |

Quantities must be in stock and between 1 and 999. A cart holds a selection without reserving it. The API checks stock again at checkout. The storefront requires shipping details. Direct API requests can order with the blank profile created by registration for compatibility with the course exercise.

To replay one checkout safely send an `Idempotency-Key` header with a nonblank value up to 80 characters. Reuse the key only for the same purchase. The server returns the stored order for that user and key even when the bag is now empty. A new purchase needs a new key.

| Starter code | Effect |
|---|---|
| `WELCOME10` | 10% off all products |
| `VINYL15` | 15% off LPs only |
| `FREESHIP` | No shipping charge |
| `BUNDLE20` | 20% off one turntable, output, accessory and LP, choosing the highest unit price in each group |

Use one active code at a time. Shipping costs $5 below a $100 subtotal and is free at or above that threshold. The server uses decimal arithmetic and rounds the discount to cents. The rate applies before shipping. The order retains the original total.

## Staff operations

| Method | Path | Behavior |
|---|---|---|
| GET | `/admin/dashboard` | Revenue, customer count, sales by day and best sellers |
| GET | `/admin/activity` | Latest 100 stock changes |
| GET | `/admin/orders` | All orders and their history |
| PATCH | `/admin/orders/{id}` | Advance one step with `{"status":"PROCESSING"}` or cancel before shipment |
| GET | `/admin/promotions` | Read the promotion list |
| PUT | `/admin/promotions` | Upsert a code with `{"code":"JAZZ10","kind":"ALL","percent":10,"active":true}` |

Promotion kinds are `ALL`, `VINYL`, `BUNDLE` and `SHIPPING`. Fulfillment follows `PLACED → PROCESSING → PACKED → SHIPPED → DELIVERED`. The first three states also permit `CANCELLED`. A cancellation restores each item once.

## Response codes

Created resources use 201. Catalog deletions return 204. Cart mutations return an updated bag. Validation errors, invalid codes and empty checkouts use 400. Missing or expired credentials produce 401. A customer trying to change inventory gets 403. A missing resource or another shopper's receipt returns 404. Stock conflicts, stale versions, blocked deletions and impossible status changes return 409. Domain errors include a readable `detail` field.

## Insomnia rehearsal

Import [capstone-insomnia-collection.yaml](../insomnia/capstone-insomnia-collection.yaml) as one collection. Check the Base Environment and run **0 – Setup** first. Its scripts get fresh customer and staff tokens. Run folders in numerical order, preserving each request's order and the shared environment. Change `newUserName` to an unused value for every repeat. The request counts are 3, 16, 12, 12, 5 and 7 across the six folders.

The runner writes sample data, changes profile and cart state, tests inventory updates and places an order. Request 2.12 restores Abbey Road to the course seed values. For a practice run isolated from the class store, launch a separate API from the `side-b-api` folder in a new PowerShell window.

```powershell
$env:MYSQL_PORT = '33307'
$env:API_PORT = '18080'
docker compose -p side-b-qa up -d --build --wait
```

Set the collection's `baseUrl` to `http://127.0.0.1:18080`. After the test, use `docker compose -p side-b-qa stop` in that window. The web verification script uses the same QA project, so finish the manual rehearsal before running it. The automated replay uses Node and Chai to execute the requests and the collection's response checks. It does not drive the Insomnia desktop UI.
