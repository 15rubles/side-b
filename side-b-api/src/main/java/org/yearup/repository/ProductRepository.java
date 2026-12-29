package org.yearup.repository;

import jakarta.persistence.LockModeType;
import java.util.*;
import org.springframework.data.jpa.repository.*;
import org.yearup.models.Product;

public interface ProductRepository extends JpaRepository<Product,Integer> {
    List<Product> findByCategoryId(int categoryId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Product p where p.productId = :id")
    Optional<Product> lockById(int id);
}
