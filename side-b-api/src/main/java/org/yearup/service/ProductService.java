package org.yearup.service;

import java.math.BigDecimal;
import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.yearup.models.Product;
import org.yearup.repository.*;

@Service
public class ProductService {

    private final ProductRepository products;
    private final InventoryRepository inventory;
    private final StoreEvents events;

    public ProductService(ProductRepository products, InventoryRepository inventory, StoreEvents events) {
        this.products = products;
        this.inventory = inventory;
        this.events = events;
    }

    public List<Product> search(
        Integer categoryId,
        BigDecimal minPrice,
        BigDecimal maxPrice,
        String subCategory
    ) {
        List<Product> candidates = categoryId == null ? products.findAll() : listByCategoryId(categoryId);
        return candidates
            .stream()
            .filter(p -> minPrice == null || p.getPrice().compareTo(minPrice) >= 0)
            .filter(p -> maxPrice == null || p.getPrice().compareTo(maxPrice) <= 0)
            .filter(
                p ->
                    subCategory == null ||
                    subCategory.isBlank() ||
                    subCategory.equalsIgnoreCase(p.getSubCategory())
            )
            .toList();
    }

    public List<Product> listByCategoryId(int id) {
        return products.findByCategoryId(id);
    }

    public Product getById(int id) {
        return products.findById(id).orElse(null);
    }

    private void validate(Product input) {
        if (
            input.getName() == null ||
            input.getName().isBlank() ||
            input.getName().length() > 100 ||
            input.getPrice() == null ||
            input.getPrice().signum() < 0 ||
            input.getPrice().scale() > 2 ||
            input.getPrice().compareTo(new BigDecimal("99999999.99")) > 0 ||
            input.getStock() < 0 ||
            input.getCategoryId() <= 0 ||
            (input.getSubCategory() != null && input.getSubCategory().length() > 20)
        ) throw new IllegalArgumentException("Check the name, category, price and stock");
    }

    @Transactional
    public Product create(Product input) {
        validate(input);
        input.setProductId(0);
        input.setVersion(null);
        var saved = products.save(input);
        inventory.log(saved, saved.getStock(), "New product");
        events.changed();
        return saved;
    }

    @Transactional
    public Product update(int id, Product input) {
        validate(input);
        var existing = products.lockById(id).orElseThrow();
        if (
            input.getVersion() != null && !input.getVersion().equals(existing.getVersion())
        ) throw new IllegalStateException(
            "Inventory changed. Reopen this product to edit the latest version."
        );
        int delta = input.getStock() - existing.getStock();
        existing.setName(input.getName());
        existing.setPrice(input.getPrice());
        existing.setCategoryId(input.getCategoryId());
        existing.setDescription(input.getDescription());
        existing.setSubCategory(input.getSubCategory());
        existing.setFeatured(input.isFeatured());
        existing.setImageUrl(input.getImageUrl());
        existing.setStock(input.getStock());
        inventory.log(existing, delta, "Stock correction");
        events.changed();
        return products.save(existing);
    }

    @Transactional
    public void delete(int id) {
        var product = products.lockById(id).orElseThrow();
        int removed = product.getStock();
        product.setStock(0);
        inventory.log(product, -removed, "Product removed");
        products.delete(product);
        events.changed();
    }

    public List<Integer> bestSellers() {
        return products.bestSellers();
    }

    public List<Integer> wishlist(int user) {
        return inventory.wishlist(user);
    }

    @Transactional
    public List<Integer> save(int user, int product, boolean wanted) {
        products.findById(product).orElseThrow();
        inventory.save(user, product, wanted);
        return wishlist(user);
    }
}
