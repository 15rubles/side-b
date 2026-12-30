package org.yearup.service;

import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.yearup.models.*;
import org.yearup.repository.*;

@Service
public class OrderService {

    private final UserRepository users;
    private final ShoppingCartRepository carts;
    private final ProductRepository products;
    private final InventoryRepository inventory;
    private final PromotionRepository promos;
    private final OrderRepository orders;
    private final ProfileService profiles;
    private final StoreEvents events;

    public OrderService(
        UserRepository users,
        ShoppingCartRepository carts,
        ProductRepository products,
        InventoryRepository inventory,
        PromotionRepository promos,
        OrderRepository orders,
        ProfileService profiles,
        StoreEvents events
    ) {
        this.users = users;
        this.carts = carts;
        this.products = products;
        this.inventory = inventory;
        this.promos = promos;
        this.orders = orders;
        this.profiles = profiles;
        this.events = events;
    }

    public Promotion.Quote quote(String code, ShoppingCart cart) {
        Promotion promotion = code == null || code.isBlank()
            ? new Promotion("", Promotion.Kind.ALL, 0, true)
            : promos.find(code).orElseThrow(() -> new IllegalArgumentException("Unknown discount code"));
        return promotion.price(cart);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Order checkout(int user, String code, String key) {
        if (key != null && (key.isBlank() || key.length() > 80)) throw new IllegalArgumentException(
            "Invalid request key"
        );
        users.lockAccount(user);
        if (key != null) {
            var replay = orders.previous(user, key);
            if (replay.isPresent()) return orders.get(replay.get(), user);
        }
        var rows = carts.findByUserId(user);
        rows.sort(Comparator.comparingInt(CartItem::getProductId));
        var cart = new ShoppingCart();
        for (var row : rows) {
            var line = new ShoppingCartItem();
            line.setProduct(adjust(row.getProductId(), -row.getQuantity(), "Checkout"));
            line.setQuantity(row.getQuantity());
            cart.add(line);
        }
        var quote = quote(code, cart);
        int id = orders.create(user, profiles.get(user), key, quote, cart);
        carts.deleteByUserId(user);
        events.changed();
        return orders.get(id, user);
    }

    private Product adjust(int productId, int delta, String reason) {
        var product = products.lockById(productId).orElseThrow();
        int remaining = Math.addExact(product.getStock(), delta);
        if (remaining < 0) throw new IllegalStateException(
            product.getName() + " has only " + product.getStock() + " left. Your cart is saved."
        );
        product.setStock(remaining);
        inventory.log(product, delta, reason);
        return product;
    }

    @Transactional(readOnly = true)
    public List<Order> list(Integer owner) {
        return orders.list(owner, null);
    }

    @Transactional(readOnly = true)
    public Order get(int id, int user) {
        return orders.get(id, user);
    }

    @Transactional(isolation = Isolation.READ_COMMITTED)
    public Order change(int actor, int id, Order.Status target, boolean admin) {
        Order.Status current = orders.lock(id);
        var order = orders.get(id, admin ? null : actor);
        if (
            target == null || (!admin && target != Order.Status.CANCELLED)
        ) throw new IllegalArgumentException("Invalid action");
        current.checkNext(target);
        if (target == Order.Status.CANCELLED) {
            order
                .items()
                .stream()
                .sorted(Comparator.comparingInt(Order.Line::productId))
                .forEach(item -> adjust(item.productId(), item.quantity(), "Cancelled #" + id));
        }
        orders.change(id, actor, target);
        events.changed();
        return orders.get(id, null);
    }
}
