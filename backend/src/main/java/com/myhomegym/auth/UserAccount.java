package com.myhomegym.auth;

import java.time.Instant;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "user_accounts")
public class UserAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true, length = 40)
    private String username;

    @Column(nullable = false, length = 100)
    private String passwordHash;

    @Column(length = 80)
    private String displayName;

    @Column(nullable = false)
    private Instant createdAt = Instant.now();

    /**
     * Sube cada vez que se cierran todas las sesiones. Cada JWT lleva la que había al emitirlo, y solo vale
     * mientras coincidan (ADR-0006). Nulo en las cuentas creadas antes de existir este campo: cuenta como 0.
     */
    private Integer sessionVersion;

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getPasswordHash() {
        return passwordHash;
    }

    public void setPasswordHash(String passwordHash) {
        this.passwordHash = passwordHash;
    }

    public String getDisplayName() {
        return displayName;
    }

    public void setDisplayName(String displayName) {
        this.displayName = displayName;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public int getSessionVersion() {
        return sessionVersion == null ? 0 : sessionVersion;
    }

    /** Invalida al momento todos los JWT emitidos hasta ahora. */
    public void invalidateAccessTokens() {
        sessionVersion = getSessionVersion() + 1;
    }
}
