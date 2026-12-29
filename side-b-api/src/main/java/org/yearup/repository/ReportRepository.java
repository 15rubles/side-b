package org.yearup.repository;

import java.math.BigDecimal;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.yearup.models.*;

@Repository
public class ReportRepository {

    private final JdbcTemplate sql;

    public ReportRepository(JdbcTemplate sql) {
        this.sql = sql;
    }

    public Map<String, Object> summary() {
        return Map.of(
            "revenue",
            sql.queryForObject(
                "SELECT COALESCE(SUM(total),0) FROM orders WHERE status <> 'CANCELLED'",
                BigDecimal.class
            ),
            "customers",
            sql.queryForObject("SELECT COUNT(*) FROM users WHERE role='ROLE_USER'", Integer.class),
            "daily",
            sql.queryForList(
                """
                SELECT DATE_FORMAT(date,'%Y-%m-%d') AS day, SUM(total) AS sales
                FROM orders WHERE status <> 'CANCELLED' AND date >= CURRENT_DATE - INTERVAL 6 DAY
                GROUP BY DATE_FORMAT(date,'%Y-%m-%d') ORDER BY day
                """
            ),
            "popular",
            sql.queryForList(
                """
                SELECT i.product_name AS name, SUM(i.quantity) AS units FROM order_line_items i
                JOIN orders o USING(order_id) WHERE o.status <> 'CANCELLED'
                GROUP BY i.product_id,i.product_name ORDER BY units DESC, name LIMIT 5
                """
            )
        );
    }

    public List<Map<String, Object>> activity() {
        return sql.queryForList("SELECT * FROM inventory_activity ORDER BY id DESC LIMIT 100");
    }
}
