# SIDE B project board

The API and web apps share this board. Each row describes a user story, its acceptance check and the component that owns it. The two required bug reports also live in the [course issue templates](../../.github/capstone-issues).

## Done

| Story | Acceptance check | Evidence |
|---|---|---|
| As a shopper I can see every matching album | An unfiltered query includes all 63 starter products, including unfeatured records | ProductServiceTest and CheckoutIntegrationTest |
| As a clerk I can correct stock | An update persists across a fresh read and stale versioned edits return 409 | ProductServiceTest and admin.spec.ts |
| As a guest I can browse categories | Three public reads work, only an administrator can write | Collection phase 1 |
| As a shopper I can return to my bag | Add twice, change quantity and clear the signed-in user's cart | Collection phase 3 |
| As a customer I can update my address | The server uses the account from the token | Collection phase 4 |
| As a shopper I can check out once | Save prices and address, then empty the cart. Return 400 for an empty cart | Collection phase 5 |
| As a buyer I can keep my cart after a stock conflict | Two buyers competing for one copy produce a 201 and a 409 | scripts/last-copy.mjs |
| As a collector I can save an unavailable title | A restock triggers a message while the storefront is open | admin.spec.ts |
| As a first-time buyer I can build a listening setup | Four eligible components qualify for a bundle price | store.spec.ts and PromotionTest |
| As an employee I can fulfill orders | The customer sees progress without a reload and cancellation restores inventory | store.spec.ts |
| As a manager I can see sales and low stock | Sales exclude cancellations, low stock means five units or fewer | ReportRepository and Overview |
| As a presenter I can run a local demonstration | Compose checks readiness and the API exposes interactive documentation | README and demo guide |

## Ready for review

- Rehearse the ten-minute walkthrough. Choose one method to explain without notes.
- Review the [GitHub Actions results](https://github.com/15rubles/side-b/actions) and the two required [bug reports](https://github.com/15rubles/side-b/issues?q=label%3Acapstone).

## Future versions in priority order

1. Persist a checkout request key through browser reloads and compare the cart revision before accepting a quote. Preserve the original receipt on a retry.
2. Let staff classify new equipment for the builder and specify connector and amplifier requirements in the database. The current catalog uses a fixed compatibility list.
3. Add confirmed email subscriptions for restock alerts. Store consent and an outbound delivery record so offline customers can receive notifications.
4. Introduce a payment sandbox with a separate payment state and verified provider callbacks before accepting real funds.
