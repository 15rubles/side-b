package org.yearup.service;

import java.time.Instant;
import java.util.*;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import org.yearup.models.*;
import org.yearup.repository.*;
import org.yearup.view.Account;

@Service
public class UserService {

    private final UserRepository users;
    private final ProfileRepository profiles;
    private final PasswordEncoder passwords;
    private final JwtEncoder tokens;

    public UserService(
        UserRepository users,
        ProfileRepository profiles,
        PasswordEncoder passwords,
        JwtEncoder tokens
    ) {
        this.users = users;
        this.profiles = profiles;
        this.passwords = passwords;
        this.tokens = tokens;
    }

    @Transactional
    public Account register(Account.Registration input) {
        if (!input.password().equals(input.confirmPassword())) throw new IllegalArgumentException(
            "Passwords do not match"
        );
        String name = input.username().toLowerCase(Locale.ROOT);
        if (users.existsByUsername(name)) throw new IllegalArgumentException("Username already in use");
        var user = users.save(new User(name, passwords.encode(input.password())));
        var profile = new Profile();
        profile.setUserId(user.getId());
        profiles.save(profile);
        return Account.from(user);
    }

    public Account.Session login(Account.Login input) {
        var user = users
            .findByUsername(input.username().strip().toLowerCase(Locale.ROOT))
            .filter(u -> passwords.matches(input.password(), u.passwordHash()))
            .orElseThrow(() ->
                new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Check your username and password")
            );
        var now = Instant.now();
        var claims = JwtClaimsSet.builder()
            .subject(String.valueOf(user.getId()))
            .issuedAt(now)
            .expiresAt(now.plusSeconds(28800))
            .claim("roles", List.of(user.getRole()))
            .build();
        var token = tokens.encode(
            JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)
        );
        return new Account.Session(token.getTokenValue(), Account.from(user));
    }
}
