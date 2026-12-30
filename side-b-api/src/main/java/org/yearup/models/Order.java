package org.yearup.models;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record Order(
    int orderId,
    int userId,
    String customer,
    LocalDateTime date,
    Status status,
    String address,
    String city,
    String state,
    String zip,
    BigDecimal subtotal,
    BigDecimal discount,
    BigDecimal shippingAmount,
    BigDecimal total,
    String promo,
    List<Line> items,
    List<Change> history
) {
    public record Line(int productId, String name, String imageUrl, BigDecimal salesPrice, int quantity) {}

    public record Change(Status status, LocalDateTime changedAt) {}

    public enum Status {
        PLACED,
        PROCESSING,
        PACKED,
        SHIPPED,
        DELIVERED,
        CANCELLED;

        public void checkNext(Status target) {
            if (target == CANCELLED && (this == PLACED || this == PROCESSING || this == PACKED)) return;
            if (target != CANCELLED && ordinal() + 1 == target.ordinal()) return;
            throw new IllegalStateException("This order has already changed or cannot make that transition");
        }
    }
}
