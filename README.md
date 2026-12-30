# SIDE B · Independent record store

A record store with two live views. A shopper can build a turntable setup and order a record. Staff see the order arrive, adjust stock and manage fulfillment. Both sites share a Spring MVC API and a MySQL database.

[Backend](side-b-api) · [Customer and staff apps](side-b-web) · [API guide](side-b-api/docs/API.md) · [Architecture](side-b-api/docs/architecture.md) · [Demo](side-b-api/docs/DEMO.md) · [Slides](side-b-api/docs/presentation/Side-B.pptx)

![SIDE B storefront showing the record of the week and the product catalog](side-b-web/docs/screens/store.png)

## Run locally

Install Docker with Compose v2 and support for `include`. From the repository root, run

```sh
docker compose up -d --build --wait
```

Flyway initializes the Record Shop data on first start. Keep the two browser tabs open to watch an order move from checkout to fulfillment.

| Local app | Demo username | Password |
|---|---|---|
| [Storefront](http://127.0.0.1:3000/) | `user` | `password` |
| [Staff desk](http://127.0.0.1:3001/) | `admin` | `password` |
| [Swagger UI](http://127.0.0.1:8080/swagger-ui/index.html) | Use `POST /login` for a token | |

These accounts are for local demonstrations. Checkout simulates payment. Run `docker compose stop` to stop the services and preserve their data.

## What happens when two buyers want the last copy?

[OrderService](side-b-api/src/main/java/org/yearup/service/OrderService.java) locks each product before checking stock. If two buyers try to buy the same last copy, the first transaction commits the sale. The second reads zero stock, rolls back and returns HTTP 409. The losing buyer keeps their cart.

```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("select p from Product p where p.productId = :id")
Optional<Product> lockById(int id);
```

[ProductRepository](side-b-api/src/main/java/org/yearup/repository/ProductRepository.java) declares the lock. [CheckoutIntegrationTest](side-b-api/src/test/java/org/yearup/CheckoutIntegrationTest.java) exercises the race against MySQL. With the local store running, `node side-b-api/scripts/last-copy.mjs` demonstrates it over HTTP and leaves two sample buyers, a product and an order in that store.

![Staff order queue and fulfillment controls](side-b-web/docs/screens/fulfillment.png)

## Project layout

- [side-b-api](side-b-api/README.md) contains Java 17, Spring Boot, JWT authentication, Flyway migrations, MySQL repositories and tests. Open this folder as a Maven project in IntelliJ IDEA.
- [side-b-web](side-b-web/README.md) contains the two React and TypeScript entry points, shared components, Vite, Nginx and Playwright tests. Open this folder in VS Code.
- [Project board](side-b-api/docs/BOARD.md) tracks user stories and planned improvements. The [backend walkthrough](side-b-api/docs/backend-files.md) maps the code to all five capstone phases.

## Verification

Run `mvn -f side-b-api/pom.xml clean verify` with a JDK supporting Java 17, Maven and Docker. To run the frontend checks, API collection, browser tests and concurrency demo in an isolated environment, use Node 22 and PowerShell 7.

```powershell
pwsh -NoProfile -File side-b-web/scripts/verify.ps1
```

For manual testing, import the [Insomnia collection](side-b-api/insomnia/capstone-insomnia-collection.yaml) and run Setup first. The [API guide](side-b-api/docs/API.md) describes test data and the individual requests.

This Year Up Capstone 3 project builds on the supplied Java starter, Record Shop data and artwork, and API test collection.
