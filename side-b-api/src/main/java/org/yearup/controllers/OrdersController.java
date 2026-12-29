package org.yearup.controllers;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.security.Principal;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.yearup.models.*;
import org.yearup.service.*;

@RestController
@CrossOrigin
@RequestMapping("/orders")
@SecurityRequirement(name = "bearer")
public class OrdersController {

    private final OrderService orders;
    private final ShoppingCartService carts;
    private final AdminService store;

    public OrdersController(OrderService orders, ShoppingCartService carts, AdminService store) {
        this.orders = orders;
        this.carts = carts;
        this.store = store;
    }

    @GetMapping("/quote")
    public Promotion.Quote quote(Principal me, @RequestParam(defaultValue = "") String promo) {
        return store.quote(promo, carts.getByUserId(Integer.parseInt(me.getName())));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Order checkout(
        Principal me,
        @RequestParam(defaultValue = "") String promo,
        @RequestHeader(value = "Idempotency-Key", required = false) String key
    ) {
        return orders.checkout(Integer.parseInt(me.getName()), promo, key);
    }

    @GetMapping
    public List<Order> list(Principal me) {
        return orders.list(Integer.parseInt(me.getName()));
    }

    @GetMapping("/{id}")
    public Order receipt(Principal me, @PathVariable int id) {
        return orders.get(id, Integer.parseInt(me.getName()));
    }

    @PostMapping("/{id}/cancel")
    public Order cancel(Principal me, @PathVariable int id) {
        return orders.change(Integer.parseInt(me.getName()), id, Order.Status.CANCELLED, false);
    }
}
