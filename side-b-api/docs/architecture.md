# SIDE B architecture

Follow one purchase from a browser to the stock row and back. Each section includes a standalone SVG for an offline walkthrough.

## 1. Local services

[Open the service diagram](diagrams/services.svg)

```mermaid
flowchart LR
  Buyer["Shopper"] --> Shop["Storefront · 3000"]
  Staff["Employee"] --> Desk["Staff desk · 3001"]
  Shop <-->|REST and SSE| API["Spring MVC · 8080"]
  Desk <-->|REST and SSE| API
  Client["Insomnia or Swagger"] --> API
  API <-->|JPA and JDBC| DB[("MySQL 8.4")]
  DB --> Volume[("records volume")]
```

The sites are two React entry points served by Nginx. Their relative `/api` URLs reach the API through the same origin. Both containers resolve the service name `api` inside the Compose network. Insomnia reaches the API directly. Outward ports bind to loopback. MySQL listens on 3306 in Docker and 33306 on the host.

## 2. MVC and checkout dependencies

[Open the class diagram](diagrams/mvc.svg)

```mermaid
classDiagram
  class OrdersController {
    +quote()
    +checkout()
    +receipt()
    +cancel()
  }
  class OrderService {
    +checkout()
    +change()
    -adjust()
  }
  class Order {
    +Status status
    +BigDecimal total
  }
  class ProductRepository {
    +lockById()
  }
  class OrderRepository {
    +previous()
    +create()
    +get()
  }
  class Promotion {
    +price()
  }
  OrdersController --> OrderService : delegates
  OrderService --> OrderRepository : receipts
  OrderService --> ProductRepository : stock
  OrderService --> Promotion : calculates quote
  OrderService --> StoreEvents : signals change
  OrderRepository --> Order : builds
  OrdersController --> Order : serializes
```

Spring MVC binds HTTP parameters and turns the returned records into JSON. The service owns the transaction. Entities and domain records describe the model. React renders the customer and employee views. Login has a separate `Account` response to keep the password hash out of JSON.

## 3. Data model

[Open the entity relationships](diagrams/schema.svg)

```mermaid
erDiagram
  USERS ||--o| PROFILES : owns
  USERS ||--o{ SHOPPING_CART : fills
  PRODUCTS ||--o{ SHOPPING_CART : selects
  USERS ||--o{ WISHLIST : saves
  PRODUCTS ||--o{ WISHLIST : appears
  CATEGORIES ||--o{ PRODUCTS : contains
  USERS ||--o{ ORDERS : places
  ORDERS ||--|{ ORDER_LINE_ITEMS : contains
  PRODUCTS ||--o{ ORDER_LINE_ITEMS : identifies
  ORDERS ||--|{ ORDER_HISTORY : tracks
  USERS ||--o{ ORDER_HISTORY : acts
  PRODUCTS ||..o{ INVENTORY_ACTIVITY : logs
  PROMOTIONS o|..o{ ORDERS : prices
  PRODUCTS {
    int product_id PK
    int category_id FK
    decimal price
    int stock
    bigint version
  }
  ORDERS {
    int order_id PK
    int user_id FK
    string request_key
    string status
    decimal total
  }
  ORDER_LINE_ITEMS {
    int order_line_item_id PK
    int order_id FK
    int product_id FK
    decimal sales_price
    int quantity
  }
```

The dashed connections to inventory activity and promotions describe historical values, with no database foreign key. Activity keeps the product name even after a listing is deleted. Orders store the coupon and money amounts at purchase. MySQL enforces uniqueness for a username, a cart line per user and product, and a non-null request key per user.

## 4. The last copy

[Open the checkout sequence](diagrams/checkout.svg)

```mermaid
sequenceDiagram
  participant A as Buyer A
  participant T1 as Transaction A
  participant DB as MySQL
  participant T2 as Transaction B
  participant B as Buyer B
  A->>T1: POST /orders
  B->>T2: POST /orders
  T1->>DB: Lock account A and read cart A
  T2->>DB: Lock account B and read cart B
  T1->>DB: Lock the shared product
  DB-->>T1: One copy
  T2->>DB: Request the same row lock
  Note over T2,DB: Wait for the first transaction
  T1->>DB: Set stock to zero, write receipt and clear cart A
  T1->>DB: Commit
  DB-->>T2: Zero copies left
  T2->>DB: Roll back, preserve cart B
  T1-->>A: 201 Created
  T2-->>B: 409 Conflict
```

Either buyer can win. Account locks also serialize two submissions by the same shopper. A replay with the same key returns the existing order. Purchases with multiple products acquire locks in ascending product ID order. When a later line fails, the rollback includes earlier inventory changes and activity rows.

## 5. Order lifecycle

[Open the status diagram](diagrams/status.svg)

```mermaid
stateDiagram-v2
  [*] --> PLACED
  PLACED --> PROCESSING
  PROCESSING --> PACKED
  PACKED --> SHIPPED
  SHIPPED --> DELIVERED
  PLACED --> CANCELLED
  PROCESSING --> CANCELLED
  PACKED --> CANCELLED
  CANCELLED --> [*]
  DELIVERED --> [*]
```

Staff move an order one step at a time. Both staff and the owner can cancel before shipment. The service locks the order before validating its current status. A second cancellation fails before it can restore stock twice.

## 6. Live updates

[Open the event sequence](diagrams/live.svg)

```mermaid
sequenceDiagram
  participant Shop as Storefront
  participant API as Spring MVC
  participant DB as MySQL
  participant Desk as Staff desk
  Shop->>API: Subscribe to GET /events
  Desk->>API: PATCH /admin/orders/4 with staff token
  API->>DB: Lock, update status and append history
  DB-->>API: Commit
  API-->>Shop: refresh
  API-->>Desk: refresh
  Shop->>API: GET /orders/4 with customer token
  API-->>Shop: Updated receipt for the owner
  Desk->>API: GET /admin/orders with staff token
  API-->>Desk: Updated queue
```

The stream sends only `connected` and `refresh`. TanStack Query refetches active data with the session in that browser tab. The same path powers low-stock data and restock alerts. This design assumes one Spring process. Multiple API instances would need a shared event channel.
