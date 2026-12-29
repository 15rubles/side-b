package org.yearup.controllers;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.security.Principal;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.yearup.models.*;
import org.yearup.service.ShoppingCartService;

@RestController
@CrossOrigin
@RequestMapping("/cart")
@SecurityRequirement(name = "bearer")
public class ShoppingCartController {

    public record Quantity(int quantity) {}

    private final ShoppingCartService cart;

    public ShoppingCartController(ShoppingCartService cart) {
        this.cart = cart;
    }

    @GetMapping
    public ShoppingCart show(Principal me) {
        return cart.getByUserId(Integer.parseInt(me.getName()));
    }

    @PostMapping("/products/{id}")
    @ResponseStatus(HttpStatus.CREATED)
    public ShoppingCart add(Principal me, @PathVariable int id) {
        return cart.add(Integer.parseInt(me.getName()), List.of(id), false);
    }

    @PostMapping("/setup")
    @ResponseStatus(HttpStatus.CREATED)
    public ShoppingCart setup(Principal me, @RequestBody List<Integer> ids) {
        return cart.add(Integer.parseInt(me.getName()), ids, true);
    }

    @PutMapping("/products/{id}")
    public ShoppingCart update(Principal me, @PathVariable int id, @RequestBody Quantity input) {
        return cart.update(Integer.parseInt(me.getName()), id, input.quantity());
    }

    @DeleteMapping("/products/{id}")
    public ShoppingCart remove(Principal me, @PathVariable int id) {
        return cart.update(Integer.parseInt(me.getName()), id, 0);
    }

    @DeleteMapping
    public ShoppingCart clear(Principal me) {
        return cart.clearCart(Integer.parseInt(me.getName()));
    }
}
