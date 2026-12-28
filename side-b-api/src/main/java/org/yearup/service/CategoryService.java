package org.yearup.service;

import org.springframework.stereotype.Service;
import org.yearup.models.Category;
import org.yearup.repository.CategoryRepository;

import java.util.List;

@Service
public class CategoryService
{
    private final CategoryRepository categoryRepository;

    public CategoryService(CategoryRepository categoryRepository)
    {
        this.categoryRepository = categoryRepository;
    }

    public List<Category> getAllCategories()
    {

        return null;
    }

    public Category getById(int categoryId)
    {

        return null;
    }

    public Category create(Category category)
    {

        return null;
    }

    public Category update(int categoryId, Category category)
    {

        return null;
    }

    public void delete(int categoryId)
    {

    }
}
