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
    void checkoutWithInvalidCodeLeavesNoInventoryEntry() {
        carts.add(1, List.of(3), false);
        var before = sql.queryForObject("SELECT COUNT(*) FROM inventory_activity", Integer.class);
        assertThrows(IllegalArgumentException.class, () -> orders.checkout(1, "UNKNOWN", "bad-code"));
        assertEquals(before, sql.queryForObject("SELECT COUNT(*) FROM inventory_activity", Integer.class));
        assertEquals(1, products.getById(3).getStock());
        assertEquals(1, carts.getByUserId(1).get(3).getQuantity());
        assertTrue(orders.list(null).isEmpty());
    }

    @Test
    void twoSubmissionsWithOneKeyUseOneOrder() throws Exception {
        carts.add(1, List.of(3), false);
        var gate = new CyclicBarrier(2);
        var pool = Executors.newFixedThreadPool(2);
        try {
            Callable<Order> attempt = () -> {
                gate.await(10, TimeUnit.SECONDS);
                return orders.checkout(1, "", "double-click");
            };
            var first = pool.submit(attempt);
            var second = pool.submit(attempt);
            assertEquals(first.get(20, TimeUnit.SECONDS).orderId(), second.get(20, TimeUnit.SECONDS).orderId());
            assertEquals(1, orders.list(null).size());
            assertEquals(0, products.getById(3).getStock());
            assertTrue(carts.getByUserId(1).getItems().isEmpty());
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void shippedOrdersKeepTheirStockAndOriginalPrice() {
        carts.add(1, List.of(3), false);
        var order = orders.checkout(1, "", "shipment");
        int id = order.orderId();
        var oldPrice = order.items().get(0).salesPrice();
        var product = products.getById(3);
        product.setPrice(oldPrice.add(java.math.BigDecimal.ONE));
        products.update(3, product);
        try {
            orders.change(2, id, Order.Status.PROCESSING, true);
            orders.change(2, id, Order.Status.PACKED, true);
            orders.change(2, id, Order.Status.SHIPPED, true);
            assertThrows(IllegalStateException.class, () -> orders.change(1, id, Order.Status.CANCELLED, false));
            var receipt = orders.get(id, 1);
            assertEquals(oldPrice, receipt.items().get(0).salesPrice());
            assertEquals(4, receipt.history().size());
            assertEquals(Order.Status.SHIPPED, receipt.status());
            assertEquals(0, products.getById(3).getStock());
        } finally {
            var latest = products.getById(3);
            latest.setPrice(oldPrice);
            products.update(3, latest);
        }
    }

    @Test
    void searchAndUpdatesReachMysql() {
        assertEquals(75, products.search(null, null, null, null).size());
        assertEquals(14, products.search(1, null, null, "Hip-Hop").size());
        assertEquals(9, products.search(1, null, null, "Rock").size());
        Product product = products.getById(3);
        product.setStock(17);
        products.update(3, product);
        assertEquals(17, products.getById(3).getStock());
    }
}
