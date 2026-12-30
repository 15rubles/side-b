package org.yearup.service;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.util.*;
import org.junit.jupiter.api.*;
import org.yearup.models.Product;
import org.yearup.repository.*;

class ProductServiceTest {

    final ProductRepository repo = mock(ProductRepository.class);
    final ProductService service = new ProductService(
        repo,
        mock(InventoryRepository.class),
        mock(StoreEvents.class)
    );
    final Product record = new Product(
        3,
        "Led Zeppelin IV",
        new BigDecimal("32.99"),
        1,
        "",
        "Rock",
        25,
        false,
        "iv.jpg"
    );
    final Product cd = new Product(
        4,
        "Kind of Blue",
        new BigDecimal("16.99"),
        2,
        "",
        "Jazz",
        40,
        true,
        "jazz.jpg"
    );

    @BeforeEach
    void setup() {
        when(repo.findAll()).thenReturn(List.of(record, cd));
        when(repo.findByCategoryId(1)).thenReturn(List.of(record));
        when(repo.lockById(3)).thenReturn(Optional.of(record));
        when(repo.save(record)).thenReturn(record);
    }

    @Test
    void searchIncludesUnfeaturedRecords() {
        assertEquals(List.of(record, cd), service.search(null, null, null, null));
    }

    @Test
    void filtersCombineAndIncludeBothPriceBoundaries() {
        assertEquals(List.of(record), service.search(1, record.getPrice(), record.getPrice(), "rock"));
        assertTrue(service.search(1, null, cd.getPrice(), null).isEmpty());
        assertEquals(List.of(cd), service.search(null, null, null, "JAZZ"));
    }

    @Test
    void updateCopiesStockAndKeepsTheOriginalId() {
        var saved = service.update(3, cd);
        assertEquals(40, saved.getStock());
        assertEquals(3, saved.getProductId());
        assertTrue(saved.isFeatured());
        verify(repo).save(record);
    }

    @Test
    void staleInventoryCannotOverwriteANewerEdit() {
        record.setVersion(7L);
        cd.setVersion(5L);
        assertThrows(IllegalStateException.class, () -> service.update(3, cd));
        assertEquals(25, record.getStock());
    }
}
