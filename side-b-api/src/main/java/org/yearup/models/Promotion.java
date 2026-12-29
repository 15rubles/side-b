package org.yearup.models;

import java.math.*;
import java.util.EnumMap;
import java.util.function.Predicate;

public record Promotion(String code, Kind kind, int percent, boolean active) {
    public record Quote(
        BigDecimal subtotal,
        BigDecimal discount,
        BigDecimal shippingAmount,
        BigDecimal total,
        String promo
    ) {}

    public enum Kind {
        ALL,
        VINYL,
        SHIPPING,
        BUNDLE;

        BigDecimal eligible(ShoppingCart cart) {
            var lines = cart.getItems().values();
            if (this == SHIPPING) return BigDecimal.ZERO;
            if (this == BUNDLE) {
                if (
                    !Setup.compatible(lines.stream().map(ShoppingCartItem::getProduct).toList())
                ) throw new IllegalArgumentException("A complete setup is required");
                var prices = new EnumMap<Setup, BigDecimal>(Setup.class);
                for (var item : lines) {
                    var product = item.getProduct();
                    if (product.getSetupType() != Setup.OTHER) prices.merge(
                        product.getSetupType(),
                        product.getPrice(),
                        BigDecimal::max
                    );
                }
                return prices.values().stream().reduce(BigDecimal.ZERO, BigDecimal::add);
            }
            Predicate<ShoppingCartItem> applies = item ->
                this == ALL || item.getProduct().getCategoryId() == 1;
            return lines
                .stream()
                .filter(applies)
                .map(ShoppingCartItem::getLineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        }
    }

    public Quote price(ShoppingCart cart) {
        if (cart.getItems().isEmpty()) throw new IllegalArgumentException("Your cart is empty");
        if (!active) throw new IllegalArgumentException("That code is inactive");
        var subtotal = cart.getTotal();
        var eligible = kind.eligible(cart);
        if (kind == Kind.VINYL && eligible.signum() == 0) throw new IllegalArgumentException(
            "Add a vinyl record to use this code"
        );
        var discount = eligible.multiply(BigDecimal.valueOf(percent, 2)).setScale(2, RoundingMode.HALF_UP);
        var shipping =
            kind == Kind.SHIPPING || subtotal.compareTo(BigDecimal.valueOf(100)) >= 0
                ? BigDecimal.ZERO
                : new BigDecimal("5.00");
        return new Quote(subtotal, discount, shipping, subtotal.subtract(discount).add(shipping), code);
    }
}
