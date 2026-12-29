package org.yearup.repository;

import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.yearup.models.Product;

@Repository
public class InventoryRepository {

    private final JdbcTemplate sql;

    public InventoryRepository(JdbcTemplate sql) {
        this.sql = sql;
    }

    public void log(Product product, int delta, String reason) {
        if (delta == 0) return;
        sql.update(
            """
            INSERT INTO inventory_activity(product_id, product_name, delta, remaining, reason)
            VALUES (?,?,?,?,?)
            """,
            product.getProductId(),
            product.getName(),
            delta,
            product.getStock(),
            reason
        );
    }

    public List<Integer> wishlist(int user) {
        return sql.queryForList("SELECT product_id FROM wishlist WHERE user_id=?", Integer.class, user);
    }

    public void save(int user, int product, boolean wanted) {
        if (wanted) sql.update(
            "INSERT INTO wishlist VALUES (?,?) ON DUPLICATE KEY UPDATE product_id=product_id",
            user,
            product
        );
        else sql.update("DELETE FROM wishlist WHERE user_id=? AND product_id=?", user, product);
    }
}
