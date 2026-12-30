package org.yearup.repository;

import jakarta.persistence.LockModeType;
import java.util.*;
import org.springframework.data.jpa.repository.*;
import org.yearup.models.Product;

public interface ProductRepository extends JpaRepository<Product, Integer> {
    List<Product> findByCategoryId(int categoryId);

    @Query(
        value = """
        SELECT i.product_id FROM order_line_items i JOIN orders o USING(order_id)
        WHERE o.status <> 'CANCELLED' GROUP BY i.product_id ORDER BY SUM(i.quantity) DESC, i.product_id
        """,
        nativeQuery = true
    )
    List<Integer> bestSellers();

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.productId = :id")
    Optional<Product> lockById(int id);
}
