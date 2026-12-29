package org.yearup.controllers;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.security.Principal;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import java.util.*;
import java.math.BigDecimal;
import org.yearup.models.*;
import org.yearup.service.*;

@RestController
@CrossOrigin
@RequestMapping("/admin")
@SecurityRequirement(name="bearer")
public class AdminController {
    public record Transition(Order.Status status) {}
    private final AdminService store;
    private final OrderService orders;

    public AdminController(AdminService store, OrderService orders) {
        this.store = store;
        this.orders = orders;
    }

    @GetMapping("/orders")
    public List<Order> orders() { return orders.list(null); }

    @PatchMapping("/orders/{id}")
    public Order move(Principal me, @PathVariable int id, @RequestBody Transition change) {
        return orders.change(Integer.parseInt(me.getName()),id,change.status(),true);
    }

    @GetMapping("/dashboard")
    public Map<String,Object> dashboard() { return store.dashboard(); }

    @GetMapping("/activity")
    public List<Map<String,Object>> activity() { return store.activity(); }

    @GetMapping("/promotions")
    public List<Promotion> codes() { return store.promotions(); }

    @PutMapping("/promotions")
    public List<Promotion> save(@RequestBody Promotion promo) { return store.save(promo); }
}
