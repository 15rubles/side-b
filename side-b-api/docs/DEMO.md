# Ten-minute class walkthrough

Open the customer and staff sites in two browser windows. Sign in as `user` and `admin` respectively. Both demo passwords are `password`. The class deck includes speaker notes. The examples use sample data only.

| Time | What to do | What to explain |
|---|---|---|
| 0–1 min | Show the storefront and staff desk side by side | React renders the screens. One Spring MVC API owns the business rules and stores data in MySQL. |
| 1–2 min | In Insomnia, run Setup first, then send `GET /products?cat=1&subCategory=Rock` | The untouched Record Shop seed contains nine rock LPs. Four carry the featured flag. Removing the unconditional featured filter restores the missing five. |
| 2–3 min | Edit stock on an item in Inventory, reload it, then restore its original value | The old update method skipped stock. The service now copies it, records a change and rejects stale edits from the staff UI. |
| 3–5 min | Build a setup or buy two copies of Currents with VINYL15. Check the shipping details and place the order | The API calculates discounts with BigDecimal. No card or real charge is involved. |
| 5–6 min | Advance the matching order to Processing in the staff queue | After the transaction commits, an anonymous event tells both apps to reload authorized data. Cancel before shipping to show restocking. |
| 6–8 min | From the API folder run `node scripts/last-copy.mjs` with Node 22 or later | It adds two temporary demo accounts and one new record to this database and leaves the resulting order visible. For a separate QA stack use `--qa`. Either buyer can win. Read the status codes, then check the remaining quantity. |
| 8–9 min | Open OrderService.checkout and ProductRepository.lockById | Explain why a transaction alone cannot prevent competing reads. Each buyer locks the same row, then checks current stock. The losing transaction rolls back. |
| 9–10 min | Show the Insomnia results and the automated test for simultaneous purchases | Invite questions. Discuss how persistent request keys and email alerts could improve the next version. |

## Practice questions

**Why lock the account before products?** Two requests from the same shopper must not both consume the same bag. All cart writes take the account lock. Product IDs are locked in ascending order so multi-item purchases follow a consistent sequence.

**What if a client retries after losing the response?** With the same user and Idempotency-Key, the service returns the previous order before it checks the now-empty cart. A new page load currently generates a new key.

**Why both JPA and JDBC?** JPA handles entity updates and row locks. The order repository uses explicit SQL for receipts, their lines and status history. Both participate in the same Spring transaction on the same data source.

**How do you keep old receipts accurate?** The order and its items store the shipping address, names, purchase prices, discount and total at checkout. The receipt never recalculates from today's listing.

**What if the network drops?** EventSource reconnects. The first connection event prompts a fresh fetch. The stream carries no private order details.

**What would you change before going live?** Replace sample credentials, add persistent secret management and HTTPS, constrain allowed origins, add login throttling and replace the simulated payment step.
