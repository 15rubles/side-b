package org.yearup.service;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.yearup.models.*;
import org.yearup.repository.*;

@Service
public class ProfileService {

    private final ProfileRepository profiles;

    public ProfileService(ProfileRepository profiles) {
        this.profiles = profiles;
    }

    public Profile get(int user) {
        return profiles.findById(user).orElseThrow();
    }

    @Transactional
    public Profile update(int user, Profile input) {
        return profiles.save(
            new Profile(
                user,
                field(input.getFirstName(), 50),
                field(input.getLastName(), 50),
                field(input.getPhone(), 20),
                field(input.getEmail(), 200),
                field(input.getAddress(), 100),
                field(input.getCity(), 50),
                field(input.getState(), 50),
                field(input.getZip(), 20)
            )
        );
    }

    private String field(String value, int max) {
        if (value == null) return "";
        if (value.length() > max) throw new IllegalArgumentException("A profile field is too long");
        return value.strip();
    }
}
