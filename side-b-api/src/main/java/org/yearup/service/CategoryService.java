package org.yearup.service;

import java.util.List;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.yearup.models.Category;
import org.yearup.repository.CategoryRepository;

@Service
public class CategoryService {

    private final CategoryRepository categories;
    private final StoreEvents events;

    public CategoryService(CategoryRepository categories, StoreEvents events) {
        this.categories = categories;
        this.events = events;
    }

    public List<Category> getAllCategories() {
        return categories.findAll();
    }

    public Category getById(int id) {
        return categories.findById(id).orElseThrow();
    }

    @Transactional
    public Category create(Category input) {
        return save(new Category(), input);
    }

    @Transactional
    public Category update(int id, Category input) {
        return save(getById(id), input);
    }

    private Category save(Category target, Category input) {
        if (
            input.getName() == null || input.getName().isBlank() || input.getName().length() > 100
        ) throw new IllegalArgumentException("Enter a category name up to 100 characters");
        target.setName(input.getName().strip());
        target.setDescription(input.getDescription());
        events.changed();
        return categories.save(target);
    }

    @Transactional
    public void delete(int id) {
        categories.delete(getById(id));
        events.changed();
    }
}
