package org.yearup.controllers;

import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;
import org.yearup.service.UserService;
import org.yearup.view.Account;

@RestController
@CrossOrigin
public class AuthenticationController {

    private final UserService users;

    public AuthenticationController(UserService users) {
        this.users = users;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public Account register(@Valid @RequestBody Account.Registration input) {
        return users.register(input);
    }

    @PostMapping("/login")
    public Account.Session login(@Valid @RequestBody Account.Login input) {
        return users.login(input);
    }
}
