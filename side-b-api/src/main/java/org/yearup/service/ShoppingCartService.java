package org.yearup.service;

import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.yearup.models.*;
import org.yearup.repository.*;

@Service
public class ShoppingCartService {

    private final ShoppingCartRepository items;
    private final ProductRepository products;
    private final UserRepository users;

    public ShoppingCartService(
        ShoppingCartRepository items,
        ProductRepository products,
        UserRepository users
    ) {
        this.items = items;
        this.products = products;
        this.users = users;
    }

    @Transactional(readOnly = true)
    public ShoppingCart getByUserId(int user) {
        var cart = new ShoppingCart();
        var rows = items.findByUserId(user);
        var counts = new HashMap<Integer, Integer>();
        rows.forEach(row -> counts.put(row.getProductId(), row.getQuantity()));
        for (var product : products.findAllById(counts.keySet())) {
            var line = new ShoppingCartItem();
            line.setProduct(product);
            line.setQuantity(counts.get(product.getProductId()));
            cart.add(line);
        }
        return cart;
    }

    @Transactional
    public ShoppingCart add(int user, List<Integer> ids, boolean setup) {
        users.lockAccount(user);
        if (
            setup &&
            (ids.size() != 4 ||
                ids.stream().anyMatch(Objects::isNull) ||
                new HashSet<>(ids).size() != ids.size() ||
                !Setup.compatible(products.findAllById(ids)))
        ) throw new IllegalArgumentException("Pick a turntable, an output, an accessory and a vinyl record");
        for (int id : ids) {
            var row = items.findByUserIdAndProductId(user, id);
            if (row == null) {
                row = new CartItem();
                row.setUserId(user);
                row.setProductId(id);
                row.setQuantity(0);
            }
            save(row, row.getQuantity() + 1);
        }
        return getByUserId(user);
    }

    @Transactional
    public ShoppingCart update(int user, int product, int quantity) {
        users.lockAccount(user);
        var item = Optional.ofNullable(items.findByUserIdAndProductId(user, product)).orElseThrow();
        if (quantity == 0) items.delete(item);
        else save(item, quantity);
        return getByUserId(user);
    }

    private void save(CartItem row, int quantity) {
        var product = products.findById(row.getProductId()).orElseThrow();
        if (quantity < 1 || quantity > 999) throw new IllegalArgumentException("Quantity must be 1 to 999");
        if (quantity > product.getStock()) throw new IllegalStateException(
            "Only " + product.getStock() + " left"
        );
        row.setQuantity(quantity);
        items.save(row);
    }

    @Transactional
    public ShoppingCart clearCart(int user) {
        users.lockAccount(user);
        items.deleteByUserId(user);
        return new ShoppingCart();
    }
}
