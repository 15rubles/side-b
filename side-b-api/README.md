# SIDE B · Record Shop API

A Spring MVC capstone for a record store. A customer can build a listening setup, save a record, apply a promotion and check out. A second browser can manage stock and fulfill the same order. Both screens refresh when the database commits a change.

[Ten-minute demo](docs/DEMO.md) · [Presentation](docs/presentation/Side-B.pptx) · [API guide](docs/API.md) · [Architecture](docs/architecture.md) · [Java guide](docs/backend-files.md) · [Local project board](docs/BOARD.md)

![The SIDE B customer site, showing the record of the week and a selection from the 63-product catalog](docs/screens/store.png)

## Start locally

Use Docker Desktop with Linux containers and a recent Docker Compose v2 with `include` support. For the full demo, keep the folders `side-b-api` and `side-b-web` next to one another. Run **one** of the following from this repository.

| Goal | Command |
|---|---|
| API, MySQL and both websites | `docker compose -f ../side-b-web/compose.yaml up -d --build --wait` |
| Just the API and MySQL | `docker compose up -d --build --wait` |
| Check the full stack | `docker compose -f ../side-b-web/compose.yaml ps` |
| Stop the full stack and keep the data | `docker compose -f ../side-b-web/compose.yaml stop` |

The first build downloads the images and dependencies. Flyway creates the schema and loads the Record Shop seed into a named MySQL volume. Restarting preserves purchases, edits and accounts. There is no manual SQL import.

| Local address | Use |
|---|---|
| [Storefront](http://127.0.0.1:3000/) | Sign in with `user` or `george` |
| [Staff desk](http://127.0.0.1:3001/) | Sign in with `admin` |
| [Swagger UI](http://127.0.0.1:8080/swagger-ui/index.html) | Sign in through `POST /login` and paste the returned token into Authorize |
| [Health](http://127.0.0.1:8080/actuator/health) | Check that the API and database are ready |
| [Rock LPs](http://127.0.0.1:8080/products?cat=1&subCategory=Rock) | See all nine matches in the original seed |

All three classroom accounts use `password`. Public registration creates customers. The demo simulates checkout and never collects card details.

## The five assignment phases

| Phase | Implementation | What to verify |
|---|---|---|
| 1. Categories | Three public reads and three administrator writes | A customer can browse and receives 403 on a write |
| 2. Product bugs | Removed the unconditional featured filter and included stock in updates | 63 products instead of 23 in the original catalog. A new request sees the changed stock |
| 3. Shopping cart | Per-account quantities in MySQL | Adding twice increments one row. A quantity of zero removes it |
| 4. Profile | One profile per user, created at registration | Editing the address uses the authenticated account ID |
| 5. Checkout | Atomic stock adjustment, order, line items, history and cart clearing | Empty carts return 400. A stock conflict returns 409 and preserves the cart |

The [two starter issues](.github/capstone-issues) and their [regression tests](src/test/java/org/yearup/service/ProductServiceTest.java) make the required fixes easy to review. The original course ZIP remains separate. This repository uses the Year Up Java starter, Record Shop sample data and an adapted copy of the course collection.

## Why two people cannot buy the last copy

A row lock makes the second transaction wait for the first. This small method in [ProductRepository](src/main/java/org/yearup/repository/ProductRepository.java) is the point where the API asks MySQL to serialize access to the product.

```java
@Lock(LockModeType.PESSIMISTIC_WRITE)
@Query("select p from Product p where p.productId = :id")
Optional<Product> lockById(int id);
```

[OrderService.checkout](src/main/java/org/yearup/service/OrderService.java) first locks the buyer's account and checks for a previous request key. It then locks products by ascending ID, checks the remaining quantity, calculates the price, saves the receipt and clears the cart. A failure on any line rolls back every write. Successful transactions send an anonymous refresh signal after commit.

Run `node scripts/last-copy.mjs` with Node 22 and a running API to try it. The script creates two buyers and a one-copy product, submits both orders together and checks the database result through the API. Expect one 201, one 409, one retained cart and zero copies left. It leaves its demonstration data in the selected store. The separate QA run below keeps this activity away from the main demo.

![Staff order queue showing a purchase moving through fulfillment](docs/screens/fulfillment.png)

## Verify

- Run `mvn clean verify` with Maven 3.9, a JDK supporting Java 17 and Docker running. The 25 JUnit cases include Mockito tests, an H2 repository test, and eight MySQL integration cases in a disposable Testcontainers database.
- With the web repository beside this one, run `pwsh -NoProfile -File ../side-b-web/scripts/verify.ps1` using PowerShell 7, Node 22 and Docker. It builds the sites, exercises the collection with Node, runs Chromium and checks the two-buyer race. Its separate Compose project keeps QA data on separate ports and stops after testing.
- For the classroom client, import the [Insomnia collection](insomnia/capstone-insomnia-collection.yaml), run Setup first, then phases 1 through 5 in order. [The API guide](docs/API.md) covers the environment, repeat runs and write effects.

The local workflows in `.github/workflows` describe checks for a future GitHub repository. The bootstrap workflow creates the two course issues once on main or master. The verification workflow runs Maven and builds the image. Only a matching version tag (`v*`) triggers the registry publishing job.

## Local configuration

Java 17, Spring Boot 4.0.2, Spring Security, Spring Data JPA, JDBC, Flyway and MySQL 8.4. To run the Java application in an IDE, start the database with `docker compose up -d --wait db` and launch `ECommerceApplication` or `mvn spring-boot:run` with port 8080 free.

- The local database defaults to `127.0.0.1:33306`, schema and user `side_b`, password `local-demo`. Set `DB_PASSWORD` before the first start to choose a different database password. An existing volume retains its own credentials.
- Compose maps `MYSQL_PORT` and `API_PORT` on the host. Outside Docker the application accepts `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USERNAME` and `DB_PASSWORD`.
- A fresh signing key on startup invalidates old sessions. For sessions that survive restarts, supply a private random `JWT_SECRET` of at least 32 bytes in the environment. Never commit a real secret.
- The equipment builder recognizes a fixed set of sample components. Stock alerts reach open sessions. [The prioritized backlog](docs/BOARD.md) covers hardware rules, offline alerts and checkout improvements.
