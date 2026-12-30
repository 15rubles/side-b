package org.yearup.view;

import jakarta.validation.constraints.*;
import java.util.List;
import org.yearup.models.User;

public record Account(int id, String username, List<Authority> authorities) {
    public record Authority(String name) {}

    public record Login(@NotBlank String username, @NotBlank @Size(max = 72) String password) {}

    public record Registration(
        @Pattern(regexp = "[a-zA-Z0-9._-]{2,50}") @NotBlank String username,
        @NotBlank @Size(min = 6, max = 72) String password,
        @NotBlank String confirmPassword,
        String role
    ) {}

    public record Session(String token, Account user) {}

    public static Account from(User user) {
        return new Account(user.getId(), user.getUsername(), List.of(new Authority(user.getRole())));
    }
}
