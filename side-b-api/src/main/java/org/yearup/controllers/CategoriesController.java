package org.yearup.controllers;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestBody;
import org.yearup.models.Category;
import org.yearup.models.Product;
import org.yearup.service.CategoryService;
import org.yearup.service.ProductService;

import java.util.List;




public class CategoriesController
{
    private CategoryService categoryService;
    private ProductService productService;


    public List<Category> getAll()
    {

        return null;
    }

    public Category getById(@PathVariable int id)
    {

        return null;
    }


    @GetMapping("{categoryId}/products")
    public List<Product> getProductsById(@PathVariable int categoryId)
    {

        return null;
    }


    public ResponseEntity<Category> addCategory(@RequestBody Category category)
    {

        return null;
    }


    public Category updateCategory(@PathVariable int id, @RequestBody Category category)
    {

        return null;
    }


    public ResponseEntity<Void> deleteCategory(@PathVariable int id)
    {

        return null;
    }
}
