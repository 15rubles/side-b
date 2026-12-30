package org.yearup.controllers;

import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.yearup.models.*;
import org.yearup.service.*;

@RestController
@CrossOrigin
@RequestMapping("/categories")
public class CategoriesController {

    private final CategoryService categories;
    private final ProductService products;

    public CategoriesController(CategoryService categories, ProductService products) {
        this.categories = categories;
        this.products = products;
    }

    @GetMapping
    public List<Category> all() {
        return categories.getAllCategories();
    }

    @GetMapping("/{id}")
    public Category get(@PathVariable int id) {
        return categories.getById(id);
    }

    @GetMapping("/{id}/products")
    public List<Product> products(@PathVariable int id) {
        categories.getById(id);
        return products.listByCategoryId(id);
    }

    @io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer")
    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Category create(@RequestBody Category category) {
        return categories.create(category);
    }

    @io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer")
    @PutMapping("/{id}")
    public Category update(@PathVariable int id, @RequestBody Category category) {
        return categories.update(id, category);
    }

    @io.swagger.v3.oas.annotations.security.SecurityRequirement(name = "bearer")
    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void delete(@PathVariable int id) {
        categories.delete(id);
    }
}
