package org.yearup.controllers;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.security.Principal;
import java.util.List;
import org.springframework.web.bind.annotation.*;
import org.yearup.service.ProductService;

@RestController
@CrossOrigin
@RequestMapping("/wishlist")
@SecurityRequirement(name = "bearer")
public class WishlistController {

    private final ProductService products;

    public WishlistController(ProductService products) {
        this.products = products;
    }

    @GetMapping
    public List<Integer> list(Principal me) {
        return products.wishlist(Integer.parseInt(me.getName()));
    }

    @PutMapping("/{id}")
    public List<Integer> add(Principal me, @PathVariable int id) {
        return products.save(Integer.parseInt(me.getName()), id, true);
    }

    @DeleteMapping("/{id}")
    public List<Integer> remove(Principal me, @PathVariable int id) {
        return products.save(Integer.parseInt(me.getName()), id, false);
    }
}
