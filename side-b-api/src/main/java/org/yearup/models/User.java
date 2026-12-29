package org.yearup.models;

import jakarta.persistence.*;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "user_id")
    private int id;

    private String username;

    @Column(name = "hashed_password")
    private String hash;

    private String role;

    protected User() {}

    public User(String username, String hash) {
        this.username = username;
        this.hash = hash;
        this.role = "ROLE_USER";
    }

    public int getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getRole() {
        return role;
    }

    public String passwordHash() {
        return hash;
    }
}
