# Backend walkthrough

All 40 application files start at [org.yearup](../src/main/java/org/yearup). Begin with the path of one order. Then use the package tables to find the code for a particular question.

## Trace one request

1. A signed-in shopper sends `POST /orders?promo=VINYL15`. The Spring Security filter verifies the bearer token. Its subject is the numeric ID of the shopper.
2. `OrdersController.checkout` binds the principal, the optional promo and the optional `Idempotency-Key`. The browser cannot select a different account by including a user ID in a body.
3. `OrderService.checkout` begins a read-committed transaction. `UserRepository.lockAccount` serializes cart operations for this account. If `OrderRepository.previous` finds a completed request with that key, the service returns its saved receipt.
4. The service sorts cart lines by product ID. For each one, `adjust` asks `ProductRepository.lockById` for a write lock. The second buyer of the same LP waits for the first transaction to finish. The service computes the remaining stock, rejects a negative result and records the quantity change.
5. `quote` resolves the promotion and calls `Promotion.price` on the current products. `OrderRepository.create` writes a receipt, one line per product and the first history row. It uses the current profile for the shipping address.
6. The transaction removes the cart and publishes a change. If it commits, `StoreEvents.publish` sends a refresh signal. The REST response contains a receipt. A runtime exception rolls back the writes and suppresses the refresh.

The [transaction diagram](diagrams/checkout.svg) shows two different buyers. A useful variation is two requests from one buyer using one key. They take turns at the account lock and resolve to one order ID.

## MVC boundaries

| Layer | Responsibility |
|---|---|
| Model | Entities hold stored state. Domain objects compute line totals, eligibility and legal fulfillment transitions. Services coordinate use cases. Repositories read and write MySQL. |
| View | Spring MVC serializes response objects as JSON. The account response deliberately omits the password hash. The two React entry points render the customer and staff screens from those responses. |
| Controller | Controllers translate HTTP parameters, identity and body fields into service calls. The advice translates expected failures to HTTP responses. |

Constructors declare required dependencies. Spring instantiates the components and supplies repository implementations. In a unit test the same constructor can receive Mockito doubles. The cart uses composition to combine lines with products. Promotion types implement distinct pricing strategies through one abstract method. Java records carry receipts and quotes across layers without exposing setters.

## Entry point, identity and representation

| File | Read this part |
|---|---|
| [ECommerceApplication](../src/main/java/org/yearup/ECommerceApplication.java) | `main` launches Spring Boot. Its location above the other packages lets component scanning discover controllers, services and repositories. |
| [WebSecurityConfig](../src/main/java/org/yearup/security/WebSecurityConfig.java) | `signingKey` chooses a runtime key or a configured secret. `encoder` and `decoder` use that key. `passwords` creates the BCrypt encoder. `security` configures the stateless filter chain, local origins, public reads and administrator routes. It reads authorities from the token's roles claim. |
| [Account](../src/main/java/org/yearup/view/Account.java) | `Login` and `Registration` define and validate incoming credentials. `from` maps a user to an ID, username and list of `Authority` values. `Session` pairs that account with the token expected by the starter client. |

## Controllers

| File | Methods and decisions |
|---|---|
| [AuthenticationController](../src/main/java/org/yearup/controllers/AuthenticationController.java) | `register` validates input and returns 201 with a public account. `login` returns the signed session. |
| [CategoriesController](../src/main/java/org/yearup/controllers/CategoriesController.java) | `all` and `get` read categories. `products` verifies that the category exists before listing products. `create`, `update` and `delete` operate on staff routes. |
| [ProductsController](../src/main/java/org/yearup/controllers/ProductsController.java) | `search` binds optional filters. `popular` lists best-selling product IDs. `getById` returns 404 when missing. `addProduct`, `updateProduct` and `deleteProduct` bind staff changes, using the URL ID for existing products. |
| [ShoppingCartController](../src/main/java/org/yearup/controllers/ShoppingCartController.java) | `show`, `add`, `setup`, `update`, `remove` and `clear` work only on the caller's bag. The `Quantity` record binds the replacement quantity. Removal passes zero to the service. |
| [WishlistController](../src/main/java/org/yearup/controllers/WishlistController.java) | `list`, `add` and `remove` return the shopper's selected IDs. |
| [ProfileController](../src/main/java/org/yearup/controllers/ProfileController.java) | `get` and `put` take the owner from the principal for both reads and updates. |
| [OrdersController](../src/main/java/org/yearup/controllers/OrdersController.java) | `quote` calculates a preview. `checkout` returns 201. `list` and `receipt` use the caller's ID. `cancel` requests only the cancellation transition. |
| [AdminController](../src/main/java/org/yearup/controllers/AdminController.java) | `orders` reads the full queue. `move` accepts a `Transition` and records the staff member's ID. `dashboard` and `activity` read reports. `codes` and `save` manage promotions. |
| [EventsController](../src/main/java/org/yearup/controllers/EventsController.java) | `events` returns an SSE subscription with content type `text/event-stream`. |
| [ApiErrors](../src/main/java/org/yearup/controllers/ApiErrors.java) | `missing` maps absent values to 404. `invalid` maps input errors to 400. `conflict` and `integrity` map stale state or database constraints to 409. Authorization is enforced by Spring Security. |

## Models

Entity accessors represent the corresponding columns. The main distinction is between mutable entities tracked by JPA and the objects built for one response.

| File | State or behavior |
|---|---|
| [User](../src/main/java/org/yearup/models/User.java) | The public constructor always sets `ROLE_USER`. `passwordHash` supplies the stored hash for login checks. Only the account projection leaves authentication. |
| [Profile](../src/main/java/org/yearup/models/Profile.java) | Shares its primary key with the owner. A new profile starts with empty contact fields. The full constructor builds a validated replacement. |
| [Category](../src/main/java/org/yearup/models/Category.java) | Category ID, name and description. Product rows point to it. |
| [Product](../src/main/java/org/yearup/models/Product.java) | Holds price, category, description, subcategory, image, stock and featured state. JPA maintains `version`. `getSetupType` delegates to `Setup.type`. |
| [CartItem](../src/main/java/org/yearup/models/CartItem.java) | One database row per account and product. Stores the quantity. Current product data is loaded separately. |
| [ShoppingCartItem](../src/main/java/org/yearup/models/ShoppingCartItem.java) | Combines a product with a quantity. `getLineTotal` multiplies price by quantity and rounds to cents. `getProductId` is an internal lookup helper. |
| [ShoppingCart](../src/main/java/org/yearup/models/ShoppingCart.java) | `add`, `get` and `contains` work with a map keyed by product ID. `getTotal` sums the lines. `getItems` exposes the map required by the starter. |
| [Setup](../src/main/java/org/yearup/models/Setup.java) | `type` classifies LPs and selected equipment IDs. `compatible` checks that all four roles appear. This checks the sample product groups only. |
| [Promotion](../src/main/java/org/yearup/models/Promotion.java) | Each `Kind` implements `eligible`. ALL uses the cart total, VINYL sums vinyl lines, SHIPPING waives freight and BUNDLE selects one highest-priced item per group. `price` validates the cart and returns a `Quote`. |
| [Order](../src/main/java/org/yearup/models/Order.java) | A purchase snapshot containing `Line` and `Change` records. `Status.checkNext` allows adjacent forward steps or cancellation before shipping. |

## Services

| File | Responsibility |
|---|---|
| [UserService](../src/main/java/org/yearup/service/UserService.java) | `register` compares both passwords, normalizes the username and stores a user and profile together. `login` verifies the hash and issues an eight-hour token. |
| [CategoryService](../src/main/java/org/yearup/service/CategoryService.java) | `getAllCategories` and `getById` read. `create` and `update` share `save` for name validation. `delete` requires an existing category. Mutations trigger refresh events. |
| [ProductService](../src/main/java/org/yearup/service/ProductService.java) | `search` combines optional filters without forcing featured status. `listByCategoryId` and `getById` support detail routes. `validate` checks product fields. `create` initializes identity and stock. `update` locks the row, compares any supplied version and logs the stock delta. `delete` logs remaining stock removed. `bestSellers`, `wishlist` and `save` support discovery and saved records. |
| [ShoppingCartService](../src/main/java/org/yearup/service/ShoppingCartService.java) | `getByUserId` combines quantity rows with a batch of products. `add` validates a setup when requested and increments lines. `update` handles changes or removals. `save` checks quantity and availability. `clearCart` deletes the buyer's rows. Every mutation locks the account first. |
| [ProfileService](../src/main/java/org/yearup/service/ProfileService.java) | `get` loads the current profile. `update` builds a replacement using the caller's ID. `field` normalizes optional input and checks column lengths. |
| [OrderService](../src/main/java/org/yearup/service/OrderService.java) | `quote` resolves the discount for both the preview and final operation. `checkout` and `adjust` implement the transaction above. `list` and `get` scope receipts. `change` locks the order, checks access and transition, and restores quantities for an accepted cancellation. |
| [AdminService](../src/main/java/org/yearup/service/AdminService.java) | `promotions`, `dashboard` and `activity` supply staff views. `save` checks the promotion code, rule and rate before persisting and announcing a change. |
| [StoreEvents](../src/main/java/org/yearup/service/StoreEvents.java) | `subscribe` registers emitters and removes disconnected clients. `changed` publishes an internal event. The transactional listener `publish` calls `send` after commit. The event contains no order or account fields. |

## Repositories

The first five interfaces inherit Spring Data JPA operations. The other four use parameterized JDBC statements on the same data source. A JPA stock update and a JDBC order insert therefore participate in the same Spring transaction.

| File | Queries |
|---|---|
| [UserRepository](../src/main/java/org/yearup/repository/UserRepository.java) | `findByUsername` and `existsByUsername` serve authentication. `lockAccount` acquires a pessimistic write lock on the buyer. |
| [ProfileRepository](../src/main/java/org/yearup/repository/ProfileRepository.java) | Inherited `findById` and `save` use the user's ID as the profile ID. |
| [CategoryRepository](../src/main/java/org/yearup/repository/CategoryRepository.java) | Inherited reads, saves and deletes provide category persistence. |
| [ProductRepository](../src/main/java/org/yearup/repository/ProductRepository.java) | `findByCategoryId` selects a group. `bestSellers` groups purchased units and excludes cancellations. `lockById` obtains the product write lock. |
| [ShoppingCartRepository](../src/main/java/org/yearup/repository/ShoppingCartRepository.java) | `findByUserId` reads all rows. `findByUserIdAndProductId` identifies a line to increment. `deleteByUserId` clears the account's cart. |
| [OrderRepository](../src/main/java/org/yearup/repository/OrderRepository.java) | `previous` looks up a checkout key for one owner. `create` saves the order and line snapshots. `lock` uses SELECT FOR UPDATE. `change` and `history` update status and append an audit row. `list` loads the lines, history and matching headers in three queries. `get` narrows that result to one receipt. |
| [InventoryRepository](../src/main/java/org/yearup/repository/InventoryRepository.java) | `log` records nonzero changes and resulting quantities. `wishlist` returns IDs. `save` adds a selection once or deletes it. |
| [PromotionRepository](../src/main/java/org/yearup/repository/PromotionRepository.java) | `all` maps stored rules to promotion objects. `find` returns an optional match, so the service decides how to report unknown codes. `save` inserts or updates by code. |
| [ReportRepository](../src/main/java/org/yearup/repository/ReportRepository.java) | `summary` calculates revenue, customer count, daily sales and the top five items. `activity` returns the latest 100 stock movements. |

## Database and tests

[Flyway migrations](../src/main/resources/db/migration) run in version order. V1 creates and seeds the Record Shop tables. V2 adds username, stock and quantity constraints. V3 adds product versions, inventory activity and saved items. V4 adds request keys, receipt fields, status history and promotion rules. Add a new migration for later schema changes so existing databases can upgrade.

| Test | What it demonstrates |
|---|---|
| [ProductServiceTest](../src/test/java/org/yearup/service/ProductServiceTest.java) | Four isolated checks for unfeatured products, combined filters, stock updates and version conflicts |
| [ProductRepositoryTest](../src/test/java/org/yearup/repository/ProductRepositoryTest.java) | A starter JPA lookup using H2 and a small test fixture |
| [PromotionTest](../src/test/java/org/yearup/PromotionTest.java) | Six tests for rates, eligibility, rounding, shipping thresholds and empty carts |
| [OrderTest](../src/test/java/org/yearup/OrderTest.java) | Six parameterized cases compare every source status with every possible target |
| [CheckoutIntegrationTest](../src/test/java/org/yearup/CheckoutIntegrationTest.java) | Eight MySQL cases cover competing buyers, duplicate requests, rollback, discounts, history, cancellation, catalog reads and edits |

Run `mvn clean verify` with Docker available. For the live HTTP demonstration, follow the [walkthrough](DEMO.md). Use the [API guide](API.md) for request bodies and return codes.
