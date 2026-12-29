package org.yearup.controllers;

import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import java.security.Principal;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.HttpStatus;
import java.util.*;
import java.math.BigDecimal;
import org.yearup.models.*;
import org.yearup.service.ProfileService;

@RestController
@CrossOrigin
@RequestMapping("/profile")
@SecurityRequirement(name="bearer")
public class ProfileController {
    private final ProfileService profiles;

    public ProfileController(ProfileService profiles) { this.profiles = profiles; }

    @GetMapping
    public Profile get(Principal me) { return profiles.get(Integer.parseInt(me.getName())); }

    @PutMapping
    public Profile put(Principal me, @RequestBody Profile input) {
        return profiles.update(Integer.parseInt(me.getName()), input);
    }
}
