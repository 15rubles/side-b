package org.yearup;

import static org.junit.jupiter.api.Assertions.*;

import java.util.*;
import java.util.concurrent.*;
import java.util.function.IntFunction;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.*;
import org.testcontainers.mysql.MySQLContainer;
import org.yearup.models.Order;
import org.yearup.models.Product;
import org.yearup.service.*;

@SpringBootTest
class CheckoutIntegrationTest {

    static final MySQLContainer database = new MySQLContainer("mysql:8.4");

    @DynamicPropertySource
    static void mysql(DynamicPropertyRegistry settings) {
        database.start();
        settings.add("spring.datasource.url", database::getJdbcUrl);
        settings.add("spring.datasource.username", database::getUsername);
        settings.add("spring.datasource.password", database::getPassword);
    }

    @AfterAll
    static void stop() {
        database.stop();
    }

    @Autowired
    OrderService orders;

    @Autowired
    ShoppingCartService carts;

    @Autowired
    ProductService products;

    @Autowired
    JdbcTemplate sql;

    @BeforeEach
    void setup() {
        sql.update("DELETE FROM shopping_cart");
        sql.update("DELETE FROM order_history");
        sql.update("DELETE FROM order_line_items");
        sql.update("DELETE FROM orders");
        sql.update("UPDATE products SET stock=1 WHERE product_id=3");
    }

    @Test
    void twoBuyersOneCopy() throws Exception {
        carts.add(1, List.of(3), false);
        carts.add(3, List.of(3), false);
        var gate = new CyclicBarrier(2);
        var pool = Executors.newFixedThreadPool(2);
        try {
            IntFunction<Callable<Integer>> buy = user -> () -> {
                gate.await(10, TimeUnit.SECONDS);
                try {
                    orders.checkout(user, "", "race-" + user);
                    return 201;
                } catch (IllegalStateException conflict) {
                    assertTrue(conflict.getMessage().contains("only 0 left"));
                    return 409;
                }
            };
            var first = pool.submit(buy.apply(1));
            var second = pool.submit(buy.apply(3));
            assertEquals(
                Set.of(201, 409),
                Set.of(first.get(20, TimeUnit.SECONDS), second.get(20, TimeUnit.SECONDS))
            );
            assertEquals(1, orders.list(null).size());
            assertEquals(0, products.getById(3).getStock());
            assertEquals(1, sql.queryForObject("SELECT COUNT(*) FROM shopping_cart", Integer.class));
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void rollbackLeavesEarlierLinesAndCartUntouched() {
        carts.add(1, List.of(1), false);
        carts.add(1, List.of(3), false);
        int before = products.getById(1).getStock();
        sql.update("UPDATE products SET stock=0 WHERE product_id=3");
        assertThrows(IllegalStateException.class, () -> orders.checkout(1, "", null));
        assertEquals(before, products.getById(1).getStock());
        assertEquals(2, carts.getByUserId(1).getItems().size());
        assertTrue(orders.list(null).isEmpty());
    }

    @Test
    void retryReturnsOriginalAndCancellationRestoresOnlyOnce() {
        carts.add(1, List.of(3), false);
        var first = orders.checkout(1, "VINYL15", "order-123");
        var retry = orders.checkout(1, "VINYL15", "order-123");
        assertEquals(first.orderId(), retry.orderId());
        assertEquals("4.95", first.discount().toPlainString());
        assertThrows(NoSuchElementException.class, () -> orders.get(first.orderId(), 3));
        assertEquals(0, products.getById(3).getStock());
        orders.change(1, first.orderId(), Order.Status.CANCELLED, false);
        assertThrows(IllegalStateException.class, () ->
            orders.change(1, first.orderId(), Order.Status.CANCELLED, false)
        );
        assertEquals(1, products.getById(3).getStock());
    }

    @Test
    void configuredSetupIsAtomicAndDiscounted() {
        carts.add(1, List.of(41, 42, 44, 5), true);
        assertTrue(orders.checkout(1, "BUNDLE20", null).discount().signum() > 0);
        assertThrows(IllegalArgumentException.class, () -> carts.add(1, List.of(41, 42, 44, 22), true));
        assertTrue(carts.getByUserId(1).getItems().isEmpty());
    }

    @Test
    void searchAndUpdatesReachMysql() {
        assertEquals(63, products.search(null, null, null, null).size());
        assertEquals(9, products.search(1, null, null, "Rock").size());
        Product product = products.getById(3);
        product.setStock(17);
        products.update(3, product);
        assertEquals(17, products.getById(3).getStock());
    }
}
