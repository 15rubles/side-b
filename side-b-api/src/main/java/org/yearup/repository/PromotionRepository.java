package org.yearup.repository;

import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;
import org.yearup.models.Promotion;

@Repository
public class PromotionRepository {

    private final JdbcTemplate sql;

    public PromotionRepository(JdbcTemplate sql) {
        this.sql = sql;
    }

    public List<Promotion> all() {
        return sql.query("SELECT * FROM promotions ORDER BY code", (r, n) ->
            new Promotion(
                r.getString("code"),
                Promotion.Kind.valueOf(r.getString("kind")),
                r.getInt("percent"),
                r.getBoolean("active")
            )
        );
    }

    public Promotion find(String code) {
        if (code == null || code.isBlank()) return new Promotion("", Promotion.Kind.ALL, 0, true);
        return all()
            .stream()
            .filter(p -> p.code().equalsIgnoreCase(code.strip()))
            .findFirst()
            .orElseThrow(() -> new IllegalArgumentException("Unknown discount code"));
    }

    public void save(Promotion promo) {
        sql.update(
            """
            INSERT INTO promotions(code,kind,percent,active) VALUES(?,?,?,?)
            ON DUPLICATE KEY UPDATE kind=?,percent=?,active=?
            """,
            promo.code(),
            promo.kind().name(),
            promo.percent(),
            promo.active(),
            promo.kind().name(),
            promo.percent(),
            promo.active()
        );
    }
}
