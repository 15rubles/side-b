package org.yearup;

import static org.junit.jupiter.api.Assertions.*;

import java.math.BigDecimal;
import org.junit.jupiter.api.*;
import org.yearup.models.*;

class PromotionTest {

    private final ShoppingCart cart = new ShoppingCart();

    private void add(int id, int category, String price) {
        var line = new ShoppingCartItem();
        line.setProduct(
            new Product(id, "Record", new BigDecimal(price), category, "", "Rock", 10, false, "")
        );
        cart.add(line);
    }

    @Test
    void vinylRateLeavesCdAtFullPrice() {
        add(1, 1, "29.99");
        add(23, 2, "16.99");
        var quote = new Promotion("VINYL15", Promotion.Kind.VINYL, 15, true).price(cart);
        assertEquals(new BigDecimal("4.50"), quote.discount());
        assertEquals(new BigDecimal("47.48"), quote.total());
    }

    @Test
    void bundleCoversOneOfEachEvenWhenCartIsLarger() {
        add(41, 3, "349.99");
        add(42, 3, "99.99");
        add(44, 3, "24.99");
        add(1, 1, "29.99");
        add(3, 1, "32.99");
        cart.get(1).setQuantity(3);
        var quote = new Promotion("BUNDLE20", Promotion.Kind.BUNDLE, 20, true).price(cart);
        assertEquals(new BigDecimal("101.59"), quote.discount());
        assertEquals(0, quote.shippingAmount().signum());
    }

    @Test
    void shippingAndDisabledCodes() {
        add(1, 1, "25.00");
        var free = new Promotion("FREE", Promotion.Kind.SHIPPING, 0, true);
        assertEquals(0, free.price(cart).shippingAmount().signum());
        assertThrows(IllegalArgumentException.class, () ->
            new Promotion("OLD", Promotion.Kind.ALL, 10, false).price(cart)
        );
    }

    @Test
    void shippingThresholdUsesTheOriginalSubtotal() {
        add(1, 1, "100.00");
        var welcome = new Promotion("WELCOME10", Promotion.Kind.ALL, 10, true);
        assertEquals(new BigDecimal("90.00"), welcome.price(cart).total());
        add(1, 1, "99.99");
        assertEquals(new BigDecimal("94.99"), welcome.price(cart).total());
    }

    @Test
    void aCdAloneQualifiesForNeitherSpecial() {
        add(23, 2, "16.99");
        for (var kind : java.util.List.of(Promotion.Kind.VINYL, Promotion.Kind.BUNDLE)) {
            var promo = new Promotion("PROMO", kind, 15, true);
            assertThrows(IllegalArgumentException.class, () -> promo.price(cart));
        }
    }

    @Test
    void emptyCartsCannotCheckOut() {
        assertThrows(IllegalArgumentException.class, () ->
            new Promotion("", Promotion.Kind.ALL, 0, true).price(cart)
        );
    }
}
