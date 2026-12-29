package org.yearup.repository;

import java.util.*;
import org.springframework.jdbc.core.*;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Repository;
import org.yearup.models.*;
import org.yearup.models.Order.Status;

@Repository
public class OrderRepository {

    private final JdbcTemplate sql;

    public OrderRepository(JdbcTemplate sql) {
        this.sql = sql;
    }

    public Optional<Integer> previous(int user, String key) {
        return sql
            .queryForList(
                "SELECT order_id FROM orders WHERE user_id=? AND request_key=?",
                Integer.class,
                user,
                key
            )
            .stream()
            .findFirst();
    }

    public int create(int user, Profile profile, String key, Promotion.Quote price, ShoppingCart cart) {
        var keys = new GeneratedKeyHolder();
        sql.update(connection -> {
            var statement = connection.prepareStatement(
                """
                INSERT INTO orders(user_id,customer,date,address,city,state,zip,shipping_amount,subtotal,discount,total,promo,request_key)
                VALUES(?,?,CURRENT_TIMESTAMP,?,?,?,?,?,?,?,?,?,?)
                """,
                java.sql.Statement.RETURN_GENERATED_KEYS
            );
            Object[] values = {
                user,
                (profile.getFirstName() + " " + profile.getLastName()).strip(),
                profile.getAddress(),
                profile.getCity(),
                profile.getState(),
                profile.getZip(),
                price.shippingAmount(),
                price.subtotal(),
                price.discount(),
                price.total(),
                price.promo(),
                key,
            };
            for (int i = 0; i < values.length; i++) statement.setObject(i + 1, values[i]);
            return statement;
        }, keys);
        int id = Objects.requireNonNull(keys.getKey()).intValue();
        for (var line : cart.getItems().values()) {
            var p = line.getProduct();
            sql.update(
                """
                INSERT INTO order_line_items(order_id,product_id,product_name,image_url,sales_price,quantity)
                VALUES(?,?,?,?,?,?)
                """,
                id,
                p.getProductId(),
                p.getName(),
                p.getImageUrl(),
                p.getPrice(),
                line.getQuantity()
            );
        }
        history(id, user, Status.PLACED);
        return id;
    }

    public Status lock(int id) {
        return sql
            .queryForList("SELECT status FROM orders WHERE order_id=? FOR UPDATE", String.class, id)
            .stream()
            .map(Status::valueOf)
            .findFirst()
            .orElseThrow();
    }

    public void change(int id, int actor, Status status) {
        sql.update("UPDATE orders SET status=? WHERE order_id=?", status.name(), id);
        history(id, actor, status);
    }

    private void history(int id, int actor, Status status) {
        sql.update(
            "INSERT INTO order_history(order_id,actor_id,status) VALUES(?,?,?)",
            id,
            actor,
            status.name()
        );
    }

    public Order get(int id, Integer owner) {
        return list(owner, id).stream().findFirst().orElseThrow();
    }

    public List<Order> list(Integer user, Integer id) {
        var lines = new HashMap<Integer, List<Order.Line>>();
        var changes = new HashMap<Integer, List<Order.Change>>();
        String where = " WHERE (? IS NULL OR o.user_id=?) AND (? IS NULL OR o.order_id=?)";
        Object[] args = { user, user, id, id };
        sql.query(
            "SELECT i.* FROM order_line_items i JOIN orders o USING(order_id)" +
                where +
                " ORDER BY order_line_item_id",
            (RowCallbackHandler) r ->
                lines
                    .computeIfAbsent(r.getInt("order_id"), k -> new ArrayList<>())
                    .add(
                        new Order.Line(
                            r.getInt("product_id"),
                            r.getString("product_name"),
                            r.getString("image_url"),
                            r.getBigDecimal("sales_price"),
                            r.getInt("quantity")
                        )
                    ),
            args
        );
        sql.query(
            "SELECT h.* FROM order_history h JOIN orders o USING(order_id)" + where + " ORDER BY h.id",
            (RowCallbackHandler) r ->
                changes
                    .computeIfAbsent(r.getInt("order_id"), k -> new ArrayList<>())
                    .add(
                        new Order.Change(
                            Status.valueOf(r.getString("status")),
                            r.getTimestamp("changed_at").toLocalDateTime()
                        )
                    ),
            args
        );
        return sql.query(
            "SELECT o.* FROM orders o" + where + " ORDER BY order_id DESC",
            (r, n) -> {
                int key = r.getInt("order_id");
                return new Order(
                    key,
                    r.getInt("user_id"),
                    r.getString("customer"),
                    r.getTimestamp("date").toLocalDateTime(),
                    Status.valueOf(r.getString("status")),
                    r.getString("address"),
                    r.getString("city"),
                    r.getString("state"),
                    r.getString("zip"),
                    r.getBigDecimal("subtotal"),
                    r.getBigDecimal("discount"),
                    r.getBigDecimal("shipping_amount"),
                    r.getBigDecimal("total"),
                    r.getString("promo"),
                    lines.getOrDefault(key, List.of()),
                    changes.getOrDefault(key, List.of())
                );
            },
            args
        );
    }
}
